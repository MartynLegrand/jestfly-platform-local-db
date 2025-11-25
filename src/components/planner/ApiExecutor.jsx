// API/Webhook execution helpers for PlannerCanvas

export async function executeWebhook(nodeData) {
  const { url, method = 'POST', headers, body, api_key, auth_type } = nodeData;
  
  if (!url) {
    throw new Error('URL não configurada');
  }

  const fetchHeaders = {
    'Content-Type': 'application/json',
  };

  // Parse custom headers
  if (headers) {
    try {
      const customHeaders = typeof headers === 'string' ? JSON.parse(headers) : headers;
      Object.assign(fetchHeaders, customHeaders);
    } catch (e) {
      console.warn('Invalid headers JSON');
    }
  }

  // Add authentication
  if (auth_type === 'api_key' && api_key) {
    fetchHeaders['Authorization'] = `Bearer ${api_key}`;
  } else if (auth_type === 'api_key_header' && api_key) {
    fetchHeaders['X-API-Key'] = api_key;
  }

  const fetchOptions = {
    method,
    headers: fetchHeaders,
  };

  // Add body for non-GET requests
  if (method !== 'GET' && body) {
    try {
      fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
    } catch (e) {
      fetchOptions.body = body;
    }
  }

  const response = await fetch(url, fetchOptions);
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return await response.json();
  }
  return await response.text();
}

export async function executeApiCall(nodeData, inputData = {}) {
  const { 
    url, 
    method = 'GET', 
    headers, 
    body_template,
    query_params,
    api_key, 
    auth_type,
    response_path 
  } = nodeData;
  
  if (!url) {
    throw new Error('URL não configurada');
  }

  // Build URL with query params
  let finalUrl = url;
  if (query_params) {
    try {
      const params = typeof query_params === 'string' ? JSON.parse(query_params) : query_params;
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        // Replace template variables
        const processedValue = String(value).replace(/\{\{(\w+)\}\}/g, (_, k) => inputData[k] || '');
        searchParams.append(key, processedValue);
      });
      finalUrl = `${url}?${searchParams.toString()}`;
    } catch (e) {
      console.warn('Invalid query params');
    }
  }

  const fetchHeaders = {
    'Content-Type': 'application/json',
  };

  // Parse custom headers
  if (headers) {
    try {
      const customHeaders = typeof headers === 'string' ? JSON.parse(headers) : headers;
      Object.assign(fetchHeaders, customHeaders);
    } catch (e) {
      console.warn('Invalid headers JSON');
    }
  }

  // Add authentication
  if (auth_type === 'bearer' && api_key) {
    fetchHeaders['Authorization'] = `Bearer ${api_key}`;
  } else if (auth_type === 'api_key' && api_key) {
    fetchHeaders['X-API-Key'] = api_key;
  } else if (auth_type === 'basic' && api_key) {
    fetchHeaders['Authorization'] = `Basic ${btoa(api_key)}`;
  }

  const fetchOptions = {
    method,
    headers: fetchHeaders,
  };

  // Process body template with input data
  if (method !== 'GET' && body_template) {
    try {
      let processedBody = body_template;
      // Replace template variables {{variable}}
      processedBody = processedBody.replace(/\{\{(\w+)\}\}/g, (_, key) => {
        return JSON.stringify(inputData[key]) || '';
      });
      fetchOptions.body = processedBody;
    } catch (e) {
      console.warn('Invalid body template');
    }
  }

  const response = await fetch(finalUrl, fetchOptions);
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  let result;
  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    result = await response.json();
  } else {
    result = await response.text();
  }

  // Extract specific path from response
  if (response_path && typeof result === 'object') {
    const paths = response_path.split('.');
    let extracted = result;
    for (const p of paths) {
      extracted = extracted?.[p];
    }
    return { full: result, extracted };
  }

  return result;
}

// Node type definitions for API/Webhook nodes
export const API_NODE_FIELDS = {
  webhook: {
    url: { type: 'text', label: 'URL', placeholder: 'https://api.example.com/webhook' },
    method: { type: 'select', label: 'Method', options: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] },
    headers: { type: 'json', label: 'Headers', placeholder: '{"Authorization": "Bearer ..."}' },
    body: { type: 'json', label: 'Body (JSON)', placeholder: '{"key": "value"}' },
    auth_type: { type: 'select', label: 'Auth Type', options: ['none', 'bearer', 'api_key', 'basic'] },
    api_key: { type: 'password', label: 'API Key / Token' },
  },
  api_call: {
    url: { type: 'text', label: 'API URL', placeholder: 'https://api.example.com/data' },
    method: { type: 'select', label: 'Method', options: ['GET', 'POST', 'PUT', 'DELETE'] },
    query_params: { type: 'json', label: 'Query Params', placeholder: '{"search": "{{input}}"}' },
    headers: { type: 'json', label: 'Headers', placeholder: '{"Content-Type": "application/json"}' },
    body_template: { type: 'json', label: 'Body Template', placeholder: '{"data": "{{input}}"}' },
    auth_type: { type: 'select', label: 'Auth Type', options: ['none', 'bearer', 'api_key', 'basic'] },
    api_key: { type: 'password', label: 'API Key / Token' },
    response_path: { type: 'text', label: 'Response Path', placeholder: 'data.results' },
  }
};