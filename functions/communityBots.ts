import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

// Perfis dos bots para gerar interações
const BOT_PROFILES = [
  { name: "Lucas Oliveira", avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Mariana Santos", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Rafael Costa", avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Bruno Almeida", avatar: "https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Carolina Lima", avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Thiago Mendes", avatar: "https://images.unsplash.com/photo-1463453091185-61582044d556?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Beatriz Rocha", avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Amanda Ribeiro", avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Gustavo Nunes", avatar: "https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=200&h=200&fit=crop&crop=face", persona: "artist" },
  { name: "Isabela Martins", avatar: "https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?w=200&h=200&fit=crop&crop=face", persona: "fan" },
  { name: "Felipe Araújo", avatar: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&h=200&fit=crop&crop=face", persona: "artist" },
  { name: "Julia Ferreira", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=face", persona: "staff" },
];

// Posts templates sobre JESTFLY
const JESTFLY_POSTS = [
  { content: "Acabei de ouvir o novo set do JESTFLY no SoundCloud, simplesmente INSANO! 🔥🎧", type: "post" },
  { content: "Quem mais tá hypado pro próximo lançamento do JESTFLY? 🚀", type: "post" },
  { content: "O JESTFLY tá revolucionando a cena eletrônica brasileira, provem que estou errado 😎", type: "post" },
  { content: "Acordei ouvindo JESTFLY e já tô pronto pra qualquer coisa! 💪🎵", type: "post" },
  { content: "A vibe do JESTFLY é diferente, cada track conta uma história 🌟", type: "post" },
  { content: "Finalmente uma plataforma que valoriza artistas e fãs de verdade! Props pro JESTFLY 🙌", type: "post" },
  { content: "Set do JESTFLY no repeat o dia todo, quem mais? 🔄🎶", type: "post" },
  { content: "Vocês viram o último vídeo do JESTFLY no YouTube? Produção impecável! 📺", type: "post" },
];

// Posts com links externos
const EXTERNAL_POSTS = [
  { 
    content: "Nova track do JESTFLY no SoundCloud! Ouçam e deixem feedback 🎧🔥",
    external_url: "https://soundcloud.com/jestflymusic",
    external_platform: "soundcloud",
    type: "soundcloud"
  },
  {
    content: "Canal do JESTFLY no YouTube tem conteúdo incrível, se inscrevam! 📺",
    external_url: "https://www.youtube.com/@JESTFLY.ONLINE",
    external_platform: "youtube",
    type: "youtube"
  },
  {
    content: "Sigam o JESTFLY no Instagram pra não perderem nada! 📸",
    external_url: "https://www.instagram.com/jestfly.co/",
    external_platform: "instagram",
    type: "instagram"
  },
];

// Comentários genéricos
const COMMENTS = [
  "Demais! 🔥",
  "Concordo totalmente!",
  "Isso aí! 💪",
  "Tô junto nessa!",
  "Melhor conteúdo! 🎧",
  "Simplesmente perfeito ✨",
  "Arrasou! 👏",
  "Que track! 🎵",
  "Vibe incrível! 🚀",
  "Isso é arte! 🎨",
  "Obrigado por compartilhar!",
  "Já virou fã! 💜",
  "Qualidade absurda!",
  "Continua assim! 👊",
  "Top demais! ⭐",
];

// Função helper para escolher item aleatório
const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { action } = await req.json();

    // Gerar posts
    if (action === 'generate_posts') {
      const numPosts = randomInt(1, 3);
      const createdPosts = [];

      for (let i = 0; i < numPosts; i++) {
        const bot = randomItem(BOT_PROFILES);
        const isExternal = Math.random() > 0.7;
        const postTemplate = isExternal ? randomItem(EXTERNAL_POSTS) : randomItem(JESTFLY_POSTS);

        const post = await base44.asServiceRole.entities.ActivityFeed.create({
          activity_type: postTemplate.type || 'post',
          user_id: `${bot.name.toLowerCase().replace(' ', '.')}@jestfly.bot`,
          user_name: bot.name,
          user_avatar: bot.avatar,
          user_persona: bot.persona,
          content: postTemplate.content,
          external_url: postTemplate.external_url || null,
          external_platform: postTemplate.external_platform || null,
          likes_count: randomInt(5, 150),
          comments_count: randomInt(0, 20),
          shares_count: randomInt(0, 10),
          visibility: 'public'
        });

        createdPosts.push(post);
      }

      return Response.json({ success: true, posts: createdPosts.length });
    }

    // Gerar likes em posts existentes
    if (action === 'generate_likes') {
      const posts = await base44.asServiceRole.entities.ActivityFeed.list('-created_date', 20);
      let likesAdded = 0;

      for (const post of posts) {
        if (Math.random() > 0.5) {
          const newLikes = randomInt(1, 10);
          await base44.asServiceRole.entities.ActivityFeed.update(post.id, {
            likes_count: (post.likes_count || 0) + newLikes
          });
          likesAdded += newLikes;
        }
      }

      return Response.json({ success: true, likes: likesAdded });
    }

    // Gerar comentários
    if (action === 'generate_comments') {
      const posts = await base44.asServiceRole.entities.ActivityFeed.list('-created_date', 15);
      let commentsAdded = 0;

      for (const post of posts) {
        if (Math.random() > 0.6) {
          const bot = randomItem(BOT_PROFILES);
          const comment = randomItem(COMMENTS);

          await base44.asServiceRole.entities.PostComment.create({
            post_id: post.id,
            author_id: `${bot.name.toLowerCase().replace(' ', '.')}@jestfly.bot`,
            author_name: bot.name,
            author_avatar: bot.avatar,
            content: comment
          });

          await base44.asServiceRole.entities.ActivityFeed.update(post.id, {
            comments_count: (post.comments_count || 0) + 1
          });

          commentsAdded++;
        }
      }

      return Response.json({ success: true, comments: commentsAdded });
    }

    // Executar todas as ações (para cron job)
    if (action === 'run_all') {
      // Posts
      const numPosts = randomInt(1, 2);
      for (let i = 0; i < numPosts; i++) {
        const bot = randomItem(BOT_PROFILES);
        const isExternal = Math.random() > 0.7;
        const postTemplate = isExternal ? randomItem(EXTERNAL_POSTS) : randomItem(JESTFLY_POSTS);

        await base44.asServiceRole.entities.ActivityFeed.create({
          activity_type: postTemplate.type || 'post',
          user_id: `${bot.name.toLowerCase().replace(' ', '.')}@jestfly.bot`,
          user_name: bot.name,
          user_avatar: bot.avatar,
          user_persona: bot.persona,
          content: postTemplate.content,
          external_url: postTemplate.external_url || null,
          external_platform: postTemplate.external_platform || null,
          likes_count: randomInt(10, 100),
          comments_count: randomInt(2, 15),
          shares_count: randomInt(1, 8),
          visibility: 'public'
        });
      }

      // Likes em posts existentes
      const posts = await base44.asServiceRole.entities.ActivityFeed.list('-created_date', 10);
      for (const post of posts) {
        if (Math.random() > 0.4) {
          await base44.asServiceRole.entities.ActivityFeed.update(post.id, {
            likes_count: (post.likes_count || 0) + randomInt(2, 15),
            views_count: (post.views_count || 0) + randomInt(10, 100)
          });
        }
      }

      // Comentários
      for (const post of posts.slice(0, 5)) {
        if (Math.random() > 0.5) {
          const bot = randomItem(BOT_PROFILES);
          await base44.asServiceRole.entities.PostComment.create({
            post_id: post.id,
            author_id: `${bot.name.toLowerCase().replace(' ', '.')}@jestfly.bot`,
            author_name: bot.name,
            author_avatar: bot.avatar,
            content: randomItem(COMMENTS)
          });
          await base44.asServiceRole.entities.ActivityFeed.update(post.id, {
            comments_count: (post.comments_count || 0) + 1
          });
        }
      }

      return Response.json({ success: true, message: 'Bot activity generated' });
    }

    return Response.json({ error: 'Invalid action' }, { status: 400 });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});