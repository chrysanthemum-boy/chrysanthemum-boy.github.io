(() => {
  const root = document.documentElement;
  const switcher = document.querySelector('.lang');
  const copy = document.getElementById('copy-email');
  const result = document.querySelector('.copy-result');
  const translations = [...document.querySelectorAll('[data-zh]')]
    .map(element => ({element, english: [...element.childNodes]}));

  function language(zh) {
    root.lang = zh ? 'zh-CN' : 'en';
    for (const {element, english} of translations) {
      if (zh) element.textContent = element.dataset.zh;
      else element.replaceChildren(...english);
    }
    switcher.textContent = zh ? 'EN' : '中文';
    switcher.setAttribute('aria-label', zh ? 'Switch to English' : '切换到中文');
    document.querySelector('nav').setAttribute('aria-label', zh ? '主导航' : 'Primary');
    copy.title = zh ? '复制邮箱地址' : 'Copy email address';
    copy.setAttribute('aria-label', copy.title);
    result.textContent = '';
    document.dispatchEvent(new Event('folio:language'));
  }
  let saved;
  try { saved = localStorage.getItem('folio-language'); } catch {}
  language(saved === 'zh-CN');
  switcher.hidden = false;
  switcher.addEventListener('click', () => {
    language(root.lang === 'en');
    try { localStorage.setItem('folio-language', root.lang); } catch {}
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try { language(localStorage.getItem('folio-language') === 'zh-CN'); } catch {}
  });

  if (!navigator.clipboard?.writeText) return;
  const email = document.querySelector('.email');
  let timeout;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const zh = root.lang === 'zh-CN';
    try {
      await navigator.clipboard.writeText(email.textContent);
      result.textContent = zh ? '邮箱已复制' : 'Email copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      result.textContent = zh ? '请复制选中的邮箱' : 'Copy the selected address';
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => { result.textContent = ''; }, 2800);
  });
})();
