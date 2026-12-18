(() => {
  const guide = document.querySelector('.guide');
  if (!guide) return;
  const get = selector => guide.querySelector(selector);
  const copy = JSON.parse(get('[data-guide]').dataset.guide);
  const topics = copy.topics;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const query = get('#guide-query');
  const intro = get('.guide-intro');
  const result = get('.guide-result');
  const action = get('.guide-action');
  const stage = get('.neural-stage');
  const canvas = get('canvas');
  const desk = get('.workstation');
  const pause = get('.guide-pause');
  const views = [...guide.querySelectorAll('.guide-view [aria-pressed]')];
  const points = [...stage.querySelectorAll('.neural-node')];
  const lines = [...stage.querySelectorAll('.neural-links g')];
  const prompts = [...guide.querySelectorAll('.guide-prompts button')];
  const gallery = '#' + document.querySelector('.invited-gallery').id;
  const experience = '#' + document.querySelector('.experience-section').id;
  const about = get('.guide-name').hash;
  const contact = document.querySelector('.header-contact').href;
  const flows = [...document.querySelectorAll('.demo-flow')];
  const demo = document.querySelector('.work-demo');
  const demoTopics = ['booking', 'video', 'finance', 'keyboard'];
  const links = {
    booking: '#demo-1-1-try', video: '#demo-2-1', finance: '#demo-3-1-try',
    keyboard: '#demo-4-1', ai: '#demo-4-2', conversation: '#demo-4-3',
    work: gallery, web: gallery, access: gallery, about, hello: about,
    experience, ecommerce: experience, contact, thanks: contact, blog: '#blog'
  };
  const choices = {
    start: ['demo', 'ai', 'experience'], hello: ['demo', 'about', 'tour'],
    about: ['experience', 'work', 'blog'], experience: ['earlier', 'ecommerce', 'contact'],
    ecommerce: ['experience', 'automation', 'contact'], ai: ['keyboard', 'video', 'blog'],
    tour: ['demo', 'ai', 'work'], work: ['demo', 'access', 'ai'], web: ['work', 'access', 'automation'],
    automation: ['booking', 'keyboard', 'finance'], access: ['demo', 'work', 'contact'],
    contact: ['experience', 'work', 'about'], blog: ['ai', 'work', 'about'],
    booking: ['another', 'finance', 'keyboard'], video: ['another', 'keyboard', 'ai'],
    keyboard: ['another', 'conversation', 'booking'], conversation: ['keyboard', 'ai', 'work'],
    finance: ['another', 'keyboard', 'booking'], unknown: ['demo', 'about', 'tour']
  };
  // Only the visitor's current tab holds this trail. No form, storage or remote model.
  const trail = [];
  let surprise = 0;
  let suggestions = choices.start;
  const current = () => trail[trail.length - 1];
  const fold = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l');
  const clean = value => fold(value).replace(/[^\p{L}\d]+/gu, ' ').trim();

  // Match specific tasks before broad interests, e.g. "AI do rezerwacji".
  const access = /\b(kod\b|kodu\b|dostep|odblok|zaproszen|hasl|pobrac|pobran|pobierz|sciagnac|download|unlock|access|invite|passcode|code\b)|邀请码|访问权|解锁|下载|密码/;
  const intents = [
    ['contact', /\b(s?kontakt|odezw|napisac do|polaczyc sie|porozmawiac z|wspolprac|linkedin|zatrudni|contact|connect|reach you|hire|work with|collaborat|e mail|email\b)|联系|合作|招聘/],
    ['blog', /\b(facebook|fb\b|blog|nowosci|aktualnosc|newsy|wiadomosci (o |ze swiata )?ai|news|updates|latest|publikuj|posty)|新闻|动态|最新|脸书/],
    ['booking', /\b(umow|umaw|rezerw|zarezerw|termin|wizy(t|c)|kalendarz|wolne godzin|book(ing| a | an | me)|appoint|schedul|availability|calendar|reschedul|reservation|time slot)|预约|预订|日历|空闲时间/],
    ['video', /\b(film|wideo|video|poradnik|youtube|you tube|tutorial|yt\b)|视频|影片|教程/],
    ['finance', /\b(finans|financ|zarab|zarob|zarobek|zlecen|zleceni|oplacal|wycen|wylicz|kalkulat|koszt|dochod|przychod|zysk|marz|budzet|staw(k|c)|ile (zost|wyjd|mi )|cash|budget|profit|earn|hourly|costs?|expens|quote\b|calculat|price a job)|利润|赚|成本|开支|财务|报价|收入|时薪/],
    ['conversation', /\b(rozmow.{0,32}jezyk|tlumacz|przetlumacz|tlumaczen|translator|translat|interpreter|different languages|across languages)|翻译|跨语言|口译/],
    ['keyboard', /\b(odpis|odpowiad|odpowiedz klient|wiadom|klawiat|dykt|podykt|pisan|pisac|pisz|napisz|redag|tekst|poprawi|android|sms|mail|keyboard|dictat|reply|replies|messag|typing|writing|write|respond|texts?)|键盘|消息|回复|写作|听写|输入法/],
    ['web', /\b(chrome|przeglad|rozszerze|wtycz|strony|web\b|browser|extension|plugin)|浏览器|插件|扩展程序|网页/],
    ['experience', /\b(doswiad|pracowa|gdzie (teraz |obecnie )?pracujes|pracujesz teraz|karier|umiejetnosc|zawod|lat pracy|staz|cv\b|rekruta|kompetenc|kwalifik|specjaliz|technolog|experience|background|career|resume\b|skills|worked|where do you work)|工作经历|经验|履历|简历|在哪.{0,2}工作/],
    ['ecommerce', /\b(e ?commerce|sklep|sprzeda|integrac|api\b|apis\b|zamow|hurtow|platnos|xml\b|json\b|wdroz|cen(y|a|owa)|monitoring cen|store|shop|orders?|integrat|retail|pricing|price monitoring)|电商|电子商务|网店|集成|订单|接口|价格/],
    ['ai', /\b(ai\b|sztuczn|inteligenc|model(e|i|u|s)?\b|chatgpt|gemini|llm|artificial intelligence)|人工智能|大模型/],
    ['automation', /\b((z|wy)?automaty|uspraw|reczni|powtarz|rutyn|czas(u)? (trace|trac)|oszczedz|proces|workflow|automat|repetitiv|manual|save time)|自动化|重复|手动|节省时间/],
    ['work', /\b(projek|aplikac|narzedz|programy|tworz|zbudow|portfolio|project|apps?\b|applications?|tools?|built|build|creat)|项目|作品|应用|工具|开发/],
    ['about', /\b(kim |kto |o tobie|o sobie|co robisz|zajmujesz|wiktor|veltoweb|who |about you|yourself|what do you do|introduce)|你是谁|介绍一下|关于你|做什么/],
    ['demo', /\b(zaskocz|przyklad|pokaz|symulac|dem(o|onstr)|wyprob|sprawdz|surprise|example|show me|try\b|simulation)|惊喜|演示|例子|试试/],
    ['thanks', /\b(dziek|thx|thank|dzieki|super\b)|谢谢|感谢/],
    ['hello', /^(hej|hejka|witaj|witam|czesc|siema|dzien dobry|dobry wieczor|hello|hi|hey|good (morning|evening))\b|你好|您好/]
  ];

  // Tolerate one missing, swapped or mistyped letter in an otherwise unknown topic.
  const keywords = {
    experience: ['doswiadczenie','umiejetnosci','experience','kariera'],
    booking: ['rezerwacje','terminy','wizyty','umawiam','booking','appointment'],
    video: ['youtube','poradnik','videos'],
    finance: ['finanse','zlecenie','budzet','wycena','finance'],
    keyboard: ['wiadomosci','wiadomosc','klawiatura','odpisywac','messages','keyboard'],
    ai: ['sztuczna','inteligencja','intelligence'],
    work: ['projekty','portfolio','aplikacje','projects'],
    contact: ['kontakt','wspolpraca','contact','linkedin'],
    ecommerce: ['integracje','ecommerce'],
    automation: ['automatyzacja','automatyzacje','automation']
  };
  function near(word, key) {
    if (Math.abs(word.length - key.length) > 1) return false;
    let i = 0;
    while (i < word.length && word[i] === key[i]) i++;
    if (word.length !== key.length) {
      return word.length > key.length ? word.slice(i+1) === key.slice(i) : key.slice(i+1) === word.slice(i);
    }
    return word.slice(i+1) === key.slice(i+1) ||
      (word[i] === key[i+1] && word[i+1] === key[i] && word.slice(i+2) === key.slice(i+2));
  }
  function similarTopic(q) {
    for (const word of q.split(' ')) {
      if (word.length < 6 || word.length > 16) continue;
      for (const [topic, words] of Object.entries(keywords)) {
        if (words.some(key => near(word, key))) return topic;
      }
    }
  }

  // Named questions draw on the same public cards as the timeline and teasers.
  const jobs = [...document.querySelectorAll('.experience-card')].map((card, i) => ({
    topic: 'experience', job: i, card,
    title: card.querySelector('.experience-company').textContent.trim() + ' · ' + card.querySelector('.experience-period').textContent.trim(),
    text: card.querySelector('.experience-summary').textContent.trim(),
    cta: copy.bioLink, href: experience
  }));
  const employers = [/\bdealavo/, /\bbase(?: com|linker)?\b/, /\b(iai\b|idosell)/,
    /\bhome pl\b/, /\b(allegro|shoper)/, /\bmagento/];
  const projects = [...document.querySelectorAll('.gallery-preview .gallery-caption')].map(card => {
    const title = card.querySelector('h3').textContent;
    return { topic: 'work', card: card.closest('.gallery-preview'), key: clean(title), title, text: card.querySelector('p').textContent,
      cta: topics.work.cta, href: gallery };
  });

  const money = new Intl.NumberFormat(document.documentElement.lang, {
    style: 'currency', currency: 'PLN', minimumFractionDigits: 0, maximumFractionDigits: 2
  });
  const time = new Intl.NumberFormat(document.documentElement.lang, {style: 'unit', unit: 'hour'});
  const priceField = document.querySelector('.demo-fields input');
  const hoursField = document.querySelector('.demo-fields label:last-child input');
  const outsideRange = { ...topics.finance, topic: 'finance', text: copy.estimate.limits, href: links.finance };
  function estimate(price, hours) {
    if (!(price > 0 && price <= Number(priceField.max) && hours >= Number(hoursField.min)
       && hours <= Number(hoursField.max) && Number.isInteger(hours * 2))) return null;
    return {
      topic: 'finance', quote: {price, hours}, href: '#demo-3-1-try',
      title: copy.estimate.title.replace('{rate}', money.format(price / hours)),
      text: copy.estimate.text.replace('{price}', money.format(price)).replace('{time}', time.format(hours)),
      cta: copy.estimate.cta
    };
  }
  function readQuote(value) {
    // Require explicit currency and duration. Don't guess when there are extra costs or amounts.
    const text = fold(value).trim().replace(/(\d),(\d)/g, '$1.$2')
      .replace(/(\d)\s(\d{3})\s*(zl|pln|兹罗提)/, '$1$2 $3');
    const follow = /^(?:a |and |what about )?(?:za |for |in )?(\d+(?:\.5)?)\s*(?:h|hours?|godz\w*|小时)?(?:呢)?[?!.]*$/.exec(text);
    if (follow && current()?.quote) return estimate(current().quote.price, Number(follow[1])) || outsideRange;
    if ((text.match(/\d+(?:\.\d+)?/g) || []).length !== 2 || /[-−]\s*\d|%/.test(text)) return null;
    const amount = /(\d+)\s*(?:zl\b|pln\b|兹罗提)|pln\s*(\d+)\b/.exec(text);
    const duration = /(\d+(?:\.\d+)?)\s*(?:godz\w*|hours?|hrs?|h\b|小时)/.exec(text);
    if (!duration || !amount || /\d\.\d+\s*(?:zl|pln|兹罗提)|pln\s*\d+\.\d/.test(text)) return null;
    return estimate(Number(amount[1] || amount[2]), Number(duration[1])) || outsideRange;
  }
  function detect(value) {
    const q = clean(value);
    if (!q) return {topic: 'unknown'};
    if (/\b(jak (dziala|zrobiles) (ta |te |to )?(stron|portfolio|map|mozg)|jak dzialasz|bot\b|chatbot|czy (to|jestes) (prawdziw|ai)|czytasz w mysl|pytani.{0,8}zapisyw|prywatnosc|how (does this|do you) work|are you (an? )?(bot|ai)|is this (real )?ai|privacy)|你是(机器人|人工智能)吗|如何运作|隐私/.test(q)) return {topic: 'tour'};
    if (access.test(q)) return {topic: 'access'};
    const quote = readQuote(value);
    if (quote) return quote;
    const job = employers.findIndex(pattern => pattern.test(q));
    if (jobs[job]) return jobs[job];
    const project = projects.find(item => item.key && q.includes(item.key));
    if (project) return project;
    if (/^(a |and |what about )?(teraz|obecnie|dzis|now|currently)\b|现在呢/.test(q)) return jobs[0];
    if (/^(a |and )?(wczesniej|przedtem|before|earlier|previous)|之前呢/.test(q)) return {topic: 'earlier'};
    if (current() && /^(a |i |and )?(co jeszcze|dalej|tak|inne|inny|nastepny|kolejny|wiecej|next|yes|another|more|what else)\b|再来|还有呢|下一个/.test(q)) {
      return {topic: suggestions[0]};
    }
    const topic = intents.find(([, pattern]) => pattern.test(q))?.[0] || similarTopic(q);
    const related = !topic || topic === 'demo' ? current()?.topic : topic;
    // Narrow a task to one of the public presets. A short follow-up can supply the detail.
    const preset = specificExample(related, q);
    if (preset) return preset;
    if (topic === 'demo' && !/zaskocz|surprise|惊喜/.test(q)) {
      if (related === 'ai') return presetAnswer(3, 1);
      if (related === 'conversation') return presetAnswer(3, 2);
      if (demoTopics.includes(related)) return {topic: 'another'};
    }
    return {topic: topic || 'unknown'};
  }

  const details = {
    booking: [/przeloz|piatek|piatk|reschedul|friday|改期|周五/, /sobot|saturday|周六|星期六/, /dzis\b|today|今天/],
    video: [/lamp|oswietl|light(ing)?\b|灯光/, /arkusz|budzet|spreadsheet|budget|表格|预算/, /\bapi\b/],
    keyboard: [/uprzejm|grzeczn|polite|礼貌/, /tlumacz|translat|翻译/, /skroc|shorten|缩短/],
    finance: [/dojazd|second trip|return trip|交通费/, /polek|polki|shel(v|f)|隔板/, /strat|dokladam|ponizej koszt|loss|亏损/]
  };
  function specificExample(topic, queryText) {
    const index = details[topic]?.findIndex(test => test.test(queryText));
    if (index >= 0) return presetAnswer(demoTopics.indexOf(topic), index + 1);
    return null;
  }

  function example(another) {
    // Start with a loss-making quote, then cycle through different activities.
    let index = demoTopics.indexOf(current()?.topic);
    let number = current()?.number ?? 0;
    if (another && index >= 0) {
      number = (number + 1) % JSON.parse(flows[index].dataset.examples).length;
    } else {
      const order = [2, 0, 3, 1];
      index = order[surprise % order.length];
      number = (3 + Math.floor(surprise++ / order.length)) % 4;
    }
    return presetAnswer(index, number);
  }
  function presetAnswer(index, number) {
    const flow = flows[index];
    const [input, , output] = JSON.parse(flow.dataset.examples)[number];
    const interactive = !!flow.dataset.times || !!flow.dataset.amounts;
    return { topic: demoTopics[index], number, title: flow.dataset.title,
      text: input + ' → ' + output, cta: interactive ? topics[demoTopics[index]].cta : copy.try,
      href: '#demo-' + (index + 1) + '-' + (number + 1) + (interactive ? '-try' : '') };
  }

  function pointFor(topic) {
    if (topic === 'longer' || topic === 'shorter') return 'finance';
    if (topic === 'ai' || topic === 'conversation') return 'keyboard';
    if (topic === 'another') return current()?.topic;
    return topic;
  }
  function light(topic) {
    const key = pointFor(topic);
    const index = points.findIndex(node => node.dataset.ask === key);
    points.forEach((point, i) => {
      point.classList.toggle('is-lit', i === index);
      lines[i].classList.toggle('is-lit', i === index);
    });
    if (index < 0) delete canvas.dataset.target;
    else if (canvas.dataset.target !== String(index + 1)) canvas.dataset.target = index + 1;
    const hint = copy.hints[index];
    query.placeholder = hint || (current() ? copy.follow : copy.prompt);
  }
  function updatePrompts() {
    const match = query.value.trim() ? detect(query.value) : null;
    const predicted = match && match.topic !== 'unknown' ? match.topic : null;
    const options = predicted ? [predicted, ...suggestions.filter(t => t !== predicted)] : suggestions;
    prompts.forEach((button, i) => {
      const topic = options[i];
      button.dataset.ask = topic;
      button.toggleAttribute('data-match', !!predicted && i === 0);
      button.querySelector('span').textContent = topic === 'demo' ? copy.surprise :
        topics[topic]?.label || copy.estimate[topic] || copy[topic];
    });
    light(match ? predicted : current()?.topic);
    query.placeholder = current() ? copy.follow : copy.prompt;
  }
  function setView(showMap) {
    stage.hidden = !showMap;
    desk.hidden = showMap;
    pause.hidden = !showMap;
    views[0].setAttribute('aria-pressed', String(showMap));
    views[1].setAttribute('aria-pressed', String(!showMap));
  }
  views.forEach((button, i) => button.addEventListener('click', () => setView(i === 0)));
  pause.addEventListener('click', () => {
    const paused = stage.dataset.paused !== 'true';
    stage.dataset.paused = String(paused);
    pause.setAttribute('aria-label', pause.title = paused ? copy.play : copy.pause);
    pause.querySelector('path').setAttribute('d', paused ? 'M7 4v16l13-8Z' : 'M9 6v12m6-12v12');
  });

  function showAnswer() {
    const answer = current();
    get('.guide-history').hidden = !answer;
    get('.guide-back').hidden = trail.length < 2;
    intro.classList.toggle('guide-intro-away', !!answer);
    result.hidden = !answer;
    get('.guide-question').textContent = answer?.question || '';
    get('.guide-title').textContent = answer?.title || '';
    get('.guide-reply').textContent = answer?.text || '';
    action.href = answer?.href || '#demo';
    action.querySelector('span').textContent = answer?.cta || '';
    if (answer?.href === contact) {
      action.target = '_blank';
      action.rel = 'noopener noreferrer';
    } else {
      action.removeAttribute('target');
      action.removeAttribute('rel');
    }
    suggestions = choices[answer?.topic] || choices.start;
    if (answer?.job >= 3) suggestions = ['ecommerce', 'work', 'contact'];
    if (answer?.quote) {
      const {price, hours} = answer.quote;
      suggestions = [
        estimate(price, hours + 1) && 'longer', estimate(price, hours - 1) && 'shorter',
        'another', 'keyboard'
      ].filter(Boolean);
    }
    query.value = '';
    points.forEach(point => point.setAttribute('aria-pressed', String(point.dataset.ask === answer?.topic)));
    if (desk.hidden || points.some(point => point.dataset.ask === pointFor(answer?.topic))) setView(true);
    updatePrompts();
    canvas.dataset.state = answer ? 'answer' : 'idle';
    const focus = answer ? get('.guide-message') : intro;
    focus.focus({preventScroll: true});
    if (guide.getBoundingClientRect().top < -8 || focus.getBoundingClientRect().bottom > innerHeight) {
      guide.scrollIntoView({block:'start', behavior: reduced.matches ? 'instant' : 'smooth'});
    }
    if (!reduced.matches && focus.animate) {
      focus.getAnimations().forEach(animation => animation.cancel());
      focus.animate([{opacity:.16, transform:'translateY(8px)'}, {opacity:1,transform:'none'}],
        {duration:280,easing:'ease-out'});
    }
  }

  function ask(match, question) {
    const topic = match.topic;
    let answer;
    if (topic === 'longer' || topic === 'shorter') {
      const {price, hours} = current().quote;
      answer = estimate(price, hours + (topic === 'longer' ? 1 : -1));
    } else if (topic === 'demo' || topic === 'another') answer = example(topic === 'another');
    else if (topic === 'earlier') answer = jobs[Math.min((current()?.job ?? 0) + 1, 3)];
    else answer = match.title ? match : { ...topics[topic], topic, href: links[topic] || '#demo' };
    trail.push({ ...answer, question });
    if (trail.length > 12) trail.shift();
    showAnswer();
  }
  function submit() {
    const value = query.value.trim();
    if (!value) {
      query.focus();
      return;
    }
    ask(detect(value), value);
  }
  function back() {
    trail.pop();
    showAnswer();
  }
  query.addEventListener('input', updatePrompts);
  query.addEventListener('focus', () => { canvas.dataset.state = 'listening'; });
  query.addEventListener('blur', () => { canvas.dataset.state = current() ? 'answer' : 'idle'; });
  query.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape') {
      if (query.value) {
        query.value = '';
        updatePrompts();
      } else if (current()) back();
    }
  });
  get('.guide-send').addEventListener('click', submit);
  get('.guide-back').addEventListener('click', back);
  get('.guide-reset').addEventListener('click', () => {
    trail.length = 0;
    showAnswer();
  });
  guide.addEventListener('keydown', e => {
    if (e.key === 'Escape' && current() && e.target !== query && !desk.contains(e.target)) back();
  });
  [...points, ...prompts].forEach((button, i) => {
    function choose() {
      if (button.hasAttribute('data-match')) submit();
      else ask({topic: button.dataset.ask}, button.textContent.trim());
    }
    for (const target of [button, lines[i]].filter(Boolean)) {
      target.addEventListener('click', choose);
      target.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') light(button.dataset.ask);
      });
      target.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse') updatePrompts();
      });
    }
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) light(button.dataset.ask);
    });
    button.addEventListener('blur', updatePrompts);
  });
  updatePrompts();

  // Keep just the last reading stop in this tab. Skimming past other sections on the
  // way back should not replace it. A draft or an open conversation always wins.
  const returnLink = document.querySelector('.back-to-top');
  returnLink.removeAttribute('title');
  returnLink.setAttribute('aria-label', copy.resume);
  const sections = [
    [document.querySelector('.blog-section'), ['blog', 'ai', 'work']],
    [document.querySelector('.experience-section'), ['experience', 'ecommerce', 'contact']],
    [document.querySelector('.profile-section'), ['about', 'experience', 'work']],
    [document.querySelector('.invited-gallery'), ['access', 'work', 'demo']]
  ];
  function demoQuestions() {
    const topic = demoTopics[Number(demo.dataset.topic) - 1] || demoTopics[0];
    return [topic, 'demo', 'automation'];
  }
  function nearbyQuestions() {
    const match = sections.find(([section]) => section.getBoundingClientRect().top < innerHeight * .58);
    return match ? match[1] : demoQuestions();
  }
  let readingTimer, readingStop;
  function offerQuestions(options) {
    readingStop = null;
    if (!options || current() || query.value || prompts.includes(document.activeElement)) return;
    suggestions = options;
    updatePrompts();
    light(suggestions[0]);
    query.placeholder = copy.prompt;
  }
  function recordStop() {
    if (!document.hidden && guide.isConnected && guide.getBoundingClientRect().bottom < 60) {
      readingStop = nearbyQuestions();
    }
  }
  window.addEventListener('scroll', () => {
    clearTimeout(readingTimer);
    if (current() || query.value) {
      readingStop = null;
      return;
    }
    if (scrollY > 240) readingTimer = setTimeout(recordStop, 850);
  }, {passive: true});
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && readingStop) offerQuestions(readingStop);
  }).observe(get('.guide-compose'));
  returnLink.addEventListener('click', () => {
    if (location.hash) history.replaceState(history.state, '', '#guide');
    clearTimeout(readingTimer);
    offerQuestions(nearbyQuestions());
    // Do not open the on-screen keyboard as the page scrolls back up.
    (current() ? get('.guide-message') : intro).focus({preventScroll: true});
  });

  const areas = ['keyboard', 'finance', 'web', 'web', 'automation', 'ai'];
  document.querySelectorAll('.expertise-strip > div').forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', 'guide');
    button.append(...item.childNodes);
    item.append(button);
    button.addEventListener('click', () => ask({topic: areas[index]}, button.textContent.trim()));
  });

  // Let the outcome of an exercise determine the next useful step.
  const next = document.querySelector('.guide-next');
  const panel = demo.querySelector('.demo-live');
  const booking = panel.querySelector('.demo-booking');
  const calculator = panel.querySelector('.demo-calculator');
  const destination = next.querySelector('a');
  function suggestNext() {
    if (demo.hidden || !demo.dataset.topic) return;
    const i = Number(demo.dataset.topic) - 1;
    const booked = i === 0 && !panel.hidden && booking.classList.contains('is-confirmed');
    const loss = i === 2 && !panel.hidden && calculator.classList.contains('is-loss');
    const topic = ['finance', 'keyboard', 'keyboard', 'booking'][i];
    next.querySelector('p').textContent = booked ? copy.afterBooking : loss ? copy.afterLoss : copy.after[i];
    destination.href = loss ? '#demo-3-' + (Number(demo.dataset.example) % 4 + 1) + '-try' : links[topic];
    destination.querySelector('span').textContent = loss ? copy.another : topics[topic].label;
    next.hidden = false;
  }
  const changes = new MutationObserver(suggestNext);
  changes.observe(demo, {attributeFilter:['data-topic','hidden']});
  changes.observe(panel, {attributeFilter:['hidden']});
  for (const control of [booking, calculator]) changes.observe(control, {attributeFilter:['class']});
  suggestNext();

  next.querySelector('[href="#guide"]').addEventListener('click', e => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if (location.hash) history.replaceState(history.state, '', '#guide');
      offerQuestions(demoQuestions());
      query.focus({preventScroll:true});
      query.scrollIntoView({block:'center', behavior: reduced.matches ? 'instant' : 'smooth'});
    }
  });
  function showPublicCard(card) {
    if (card.closest('#gallery-extra[inert]')) document.querySelector('.gallery-more').click();
    if (card.hidden) document.querySelector('.experience-more').click();
    card.tabIndex = -1;
    card.focus({preventScroll:true});
    card.addEventListener('blur', () => card.removeAttribute('tabindex'), {once:true});
    card.scrollIntoView({block:'center', behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  for (const link of [action, destination]) link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target) return;
    const card = current()?.card;
    if (link === action && card && !card.parentElement.closest('[hidden]')) {
      e.preventDefault();
      showPublicCard(card);
      return;
    }
    if (link === action && current()?.quote) {
      const request = new CustomEvent('guide:estimate', { detail: current().quote, cancelable: true });
      if (!demo.dispatchEvent(request)) {
        e.preventDefault();
        return;
      }
    }
    if (link.hash === location.hash && link.hash.startsWith('#demo-')) {
      e.preventDefault();
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  });
})();
