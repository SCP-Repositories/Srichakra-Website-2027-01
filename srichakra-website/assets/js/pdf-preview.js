(() => {
  const dialog = document.createElement('dialog');
  dialog.id = 'pdf-preview';
  dialog.setAttribute('aria-labelledby', 'pdf-preview-title');
  dialog.innerHTML = '<div class="pdf-preview-head"><strong id="pdf-preview-title">PDF preview</strong><button class="pdf-preview-close" type="button" aria-label="Close PDF preview">×</button></div><iframe id="pdf-preview-frame" title="PDF preview"></iframe>';
  document.body.append(dialog);

  const frame = dialog.querySelector('#pdf-preview-frame');
  const title = dialog.querySelector('#pdf-preview-title');

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-pdf-preview]');
    if (!link) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    frame.src = link.href;
    title.textContent = link.textContent.trim();
    dialog.showModal();
    dialog.querySelector('.pdf-preview-close').focus();
  });

  dialog.querySelector('.pdf-preview-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => { frame.removeAttribute('src'); });
})();
