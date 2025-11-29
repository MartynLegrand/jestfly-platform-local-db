import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * Google Calendar Sync - Sincroniza bookings confirmados com o calendário
 * 
 * Endpoints:
 * - POST: Criar evento no calendário
 * - GET: Listar eventos do calendário
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const method = req.method;

    if (method === 'POST') {
      // Criar evento no calendário
      const body = await req.json();
      const { booking_id, title, description, start_time, end_time, attendee_email } = body;

      if (!booking_id || !title || !start_time || !end_time) {
        return Response.json({ error: 'Missing required fields' }, { status: 400 });
      }

      // Obter access token do Google Calendar
      let accessToken;
      try {
        accessToken = await base44.asServiceRole.connectors.getAccessToken("googlecalendar");
      } catch (error) {
        return Response.json({ 
          error: 'Google Calendar not connected',
          message: 'Por favor, conecte sua conta do Google Calendar nas configurações'
        }, { status: 401 });
      }

      // Criar evento no Google Calendar
      const event = {
        summary: title,
        description: description || '',
        start: {
          dateTime: start_time,
          timeZone: 'America/Sao_Paulo'
        },
        end: {
          dateTime: end_time,
          timeZone: 'America/Sao_Paulo'
        },
        attendees: attendee_email ? [{ email: attendee_email }] : [],
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 24 * 60 }, // 1 dia antes
            { method: 'popup', minutes: 30 } // 30 min antes
          ]
        },
        conferenceData: {
          createRequest: {
            requestId: `jestfly-${booking_id}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' }
          }
        }
      };

      const calendarResponse = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(event)
        }
      );

      if (!calendarResponse.ok) {
        const errorData = await calendarResponse.text();
        console.error('Google Calendar API error:', errorData);
        return Response.json({ 
          error: 'Failed to create calendar event',
          details: errorData
        }, { status: 500 });
      }

      const calendarEvent = await calendarResponse.json();

      // Atualizar booking com ID do evento e link do Meet
      await base44.asServiceRole.entities.Booking.update(booking_id, {
        calendar_event_id: calendarEvent.id,
        meeting_link: calendarEvent.hangoutLink || calendarEvent.conferenceData?.entryPoints?.[0]?.uri,
        calendar_synced: true
      });

      return Response.json({
        success: true,
        event_id: calendarEvent.id,
        meeting_link: calendarEvent.hangoutLink,
        html_link: calendarEvent.htmlLink
      });

    } else if (method === 'GET') {
      // Listar eventos do calendário
      const url = new URL(req.url);
      const timeMin = url.searchParams.get('timeMin') || new Date().toISOString();
      const timeMax = url.searchParams.get('timeMax');
      const maxResults = url.searchParams.get('maxResults') || '50';

      let accessToken;
      try {
        accessToken = await base44.asServiceRole.connectors.getAccessToken("googlecalendar");
      } catch (error) {
        return Response.json({ 
          error: 'Google Calendar not connected',
          events: []
        }, { status: 200 });
      }

      let calendarUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&maxResults=${maxResults}&singleEvents=true&orderBy=startTime`;
      
      if (timeMax) {
        calendarUrl += `&timeMax=${encodeURIComponent(timeMax)}`;
      }

      const calendarResponse = await fetch(calendarUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!calendarResponse.ok) {
        const errorData = await calendarResponse.text();
        console.error('Google Calendar API error:', errorData);
        return Response.json({ error: 'Failed to fetch events', events: [] }, { status: 200 });
      }

      const data = await calendarResponse.json();

      return Response.json({
        success: true,
        events: data.items || []
      });

    } else {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

  } catch (error) {
    console.error('Google Calendar sync error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});