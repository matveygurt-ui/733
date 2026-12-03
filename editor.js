(() => {
  'use strict';
  const { pages, edition } = window.courseSource;
  const keys = Object.keys(pages);
  const preview = document.querySelector('#preview');
  const select = document.querySelector('#lesson');
  const toggle = document.querySelector('#edit');
  const save = document.querySelector('#save');
  const folder = document.querySelector('#folder');
  const status = document.querySelector('#status');
  const local = location.protocol === 'file:';
  const storageKey = '733-course-edits:' + edition;
  let drafts = {};
  let persistent = true;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) drafts = JSON.parse(saved) || {};
    else if (window.courseSource.previous) {
      // Retain personal edits only where the underlying lesson field is unchanged.
      const { edition: previousEdition, ranges } = window.courseSource.previous;
      const previous = JSON.parse(localStorage.getItem('733-course-edits:' + previousEdition) || '{}');
      for (const [key, spans] of Object.entries(ranges)) {
        for (const [index, value] of Object.entries(previous[key] || {})) {
          const i = Number(index);
          const span = spans.find(([start, , count]) => i >= start && i < start + count);
          if (span && Number.isInteger(i) && typeof value === 'string') {
            (drafts[key] ||= {})[span[1] + i - span[0]] = value;
          }
        }
      }
      localStorage.setItem(storageKey, JSON.stringify(drafts));
    }
  }
  catch { persistent = false; }

  const [action, initial] = location.hash.slice(1).split('/');
  let page = keys.includes(initial) ? initial : 'index';
  let editing = action === 'edit';
  let busy = false;
  const parse = html => new DOMParser().parseFromString(html, 'text/html');
  const selector = 'h1,h2,h3,h4,.lesson > p:not(.crumb),.reading p,.reading li,.reading blockquote,.reading th,.reading td,.reading pre,.quiz legend,.quiz label span,.chapter-head p,.chapter-id,.module summary,.module li a';
  function fields(root) {
    return Array.from(root.querySelectorAll(selector)).filter(el => !el.querySelector(selector));
  }

  // Local drafts may contain browser-created formatting. Keep text formatting and safe links only.
  function clean(markup) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    for (const el of [...template.content.querySelectorAll('*')].reverse()) {
      if (!['B','STRONG','I','EM','U','A','BR','DIV','P','CODE','S','SPAN'].includes(el.tagName)) {
        el.replaceWith(...el.childNodes);
        continue;
      }
      const href = el.getAttribute('href') || '';
      for (const attr of Array.from(el.attributes)) el.removeAttribute(attr.name);
      if (el.tagName === 'A' && /^(?:https?:\/\/|(?:index|c[12]-\d\d)\.html(?:#|$))/.test(href)) el.setAttribute('href', href);
    }
    return template.innerHTML;
  }

  function apply(root, key) {
    const nodes = fields(root);
    for (const [i, value] of Object.entries(drafts[key] || {})) {
      if (/^\d+$/.test(i) && nodes[i] && typeof value === 'string') nodes[i].innerHTML = clean(value);
    }
    return nodes;
  }
  function title(key) {
    const d = parse(pages[key]);
    apply(d.querySelector('main'), key);
    return d.querySelector('h1').textContent.trim();
  }
  function syncCatalog(main) {
    const nodes = fields(main);
    for (const link of main.querySelectorAll('.module li a')) {
      const key = link.getAttribute('href').replace('.html','');
      if (drafts[key]?.[0] !== undefined && drafts.index?.[nodes.indexOf(link)] === undefined) link.textContent = title(key);
    }
  }
  function note(text) { status.textContent = text; }
  function remember() {
    try { localStorage.setItem(storageKey, JSON.stringify(drafts)); persistent = true; }
    catch { persistent = false; }
  }
  function show() {
    const doc = parse(pages[page]);
    doc.querySelectorAll('main script').forEach(el => el.remove());
    preview.replaceChildren(...doc.querySelector('main').childNodes);
    const nodes = apply(preview, page);
    if (page === 'index') syncCatalog(preview);
    for (const [i,el] of nodes.entries()) {
      if (!editing) continue;
      el.contentEditable = 'plaintext-only';
      el.dataset.field = i;
      el.spellcheck = true;
    }
    const form = preview.querySelector('form');
    if (form) {
      if (editing) {
        preview.querySelector('.quiz').open = true;
        form.querySelectorAll('input,button').forEach(el => el.disabled = true);
      } else bindCourseQuiz(form);
    }
    select.value = page;
    toggle.textContent = editing ? 'Готово' : 'Редактировать';
    toggle.setAttribute('aria-pressed',String(editing));
    note(editing ? 'Нажми на выделенный текст, чтобы изменить его. Для передачи всего курса нажми «Сохранить копию».' : '«Сохранить копию» скачивает обе главы с твоими правками, тестами и видео.');
    if (!persistent) note('Браузер не сохраняет черновик. Скачай копию до закрытия страницы.');
    history.replaceState(null,'','#'+(editing?'edit':'view')+'/'+page);
  }
  for (const key of keys) {
    const label = key === 'index' ? 'Оглавление' : key[1]+'.'+Number(key.slice(3))+' — '+title(key);
    select.add(new Option(label,key));
  }
  preview.addEventListener('input',event => {
    const el = event.target.closest('[data-field]');
    if (!editing || !el) return;
    if (persistent) {
      try {
    const saved = localStorage.getItem(storageKey);
    if (saved) drafts = JSON.parse(saved) || {};
    else if (window.courseSource.previous) {
      // Retain personal edits only where the underlying lesson field is unchanged.
      const { edition: previousEdition, ranges } = window.courseSource.previous;
      const previous = JSON.parse(localStorage.getItem('733-course-edits:' + previousEdition) || '{}');
      for (const [key, spans] of Object.entries(ranges)) {
        for (const [index, value] of Object.entries(previous[key] || {})) {
          const i = Number(index);
          const span = spans.find(([start, , count]) => i >= start && i < start + count);
          if (span && Number.isInteger(i) && typeof value === 'string') {
            (drafts[key] ||= {})[span[1] + i - span[0]] = value;
          }
        }
      }
      localStorage.setItem(storageKey, JSON.stringify(drafts));
    }
  } catch { persistent = false; }
    }
    (drafts[page] ||= {})[el.dataset.field] = clean(el.innerHTML);
    remember();
    note(persistent ? 'Правки сохранены в этом браузере. Чтобы передать их, скачай копию.' : 'Правки пока только в этой вкладке. Скачай копию перед выходом.');
  });
  function navigate(key) { page=key; show(); window.scrollTo(0,0); }
  select.addEventListener('change',() => navigate(select.value));
  toggle.addEventListener('click',() => { editing=!editing; show(); });
  preview.addEventListener('click',event => {
    const link=event.target.closest('a');
    if (!link) return;
    if (editing && link.closest('[contenteditable]')) { event.preventDefault(); return; }
    const key=(link.getAttribute('href')||'').split('#')[0].replace(/\.html$/,'');
    if (keys.includes(key)) { event.preventDefault(); navigate(key); }
  });

  function exportedPages() {
    const output = {};
    for (const key of keys) {
      const doc=parse(pages[key]);
      const main=doc.querySelector('main');
      const nodes=apply(main,key);
      if (key==='index') syncCatalog(main);
      for (const [i,el] of nodes.entries()) {
        if (drafts[key]?.[i] !== undefined && !el.textContent.trim() && el.matches('.reading p,.reading h2,.reading h3,.reading li')) el.remove();
      }
      doc.title = main.querySelector('h1').textContent+' · 733 Agency';
      const video=main.querySelector('video');
      if (video) video.setAttribute('aria-label',main.querySelector('h1').textContent);
      output[key]='<!doctype html>'+doc.documentElement.outerHTML;
    }
    return output;
  }
  const staticFiles=['course.css','quiz.js','editor.html','editor.js','jszip.min.js','jszip-license.txt'];
  const files=staticFiles.concat(keys.filter(k=>k!=='index').flatMap(k=>['media/'+k+'.mp4','media/'+k+'.jpg']));
  async function exportZip(picked) {
    if (busy) return;
    busy=true; save.disabled=true; toggle.disabled=true; select.disabled=true;
    try {
      if (picked) {
        const missing=files.find(name=>!picked.has(name));
        if (missing) throw new Error('В выбранной папке нет '+missing+'. Выбери распакованную папку 733agency целиком.');
      }
      const updated=exportedPages();
      const zip=new JSZip();
      const root=zip.folder('733agency');
      for (const [key,html] of Object.entries(updated)) root.file(key+'.html',html);
      root.file('course-data.js','window.courseSource='+JSON.stringify({edition:Date.now().toString(36),pages:updated})+';');
      for (const [n,name] of files.entries()) {
        let data;
        if (picked) data=picked.get(name);
        else {
          const res=await fetch(name);
          if (!res.ok) throw new Error('Не удалось загрузить '+name+'.');
          data=await res.blob();
        }
        root.file(name,data);
        note('Собираю архив: '+(n+1)+' из '+files.length+' файлов.');
      }
      const blob=await zip.generateAsync({type:'blob',compression:'STORE'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='733 Agency — копия обучения.zip';
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      note('Копия готова. Распакуй ZIP и открой index.html.');
    } catch (error) { note('Не удалось сохранить копию. '+error.message); }
    finally {busy=false;save.disabled=false;toggle.disabled=false;select.disabled=false;}
  }
  function copy() {
    if (local) {
      note('Выбери папку 733agency, в которой лежат index.html и media. Видео будут добавлены в архив прямо с устройства.');
      folder.value='';folder.click();
    } else exportZip();
  }
  folder.addEventListener('change',()=>{
    if (!folder.files.length) return;
    const picked=new Map(Array.from(folder.files,f=>[f.webkitRelativePath.split('/').slice(1).join('/'),f]));
    exportZip(picked);
  });
  save.addEventListener('click',copy);
  show();
  if (action==='copy') {
    if (local) note('Нажми «Сохранить копию» и выбери распакованную папку 733agency. В ZIP войдут обе главы и видео.');
    else copy();
  }
})();
