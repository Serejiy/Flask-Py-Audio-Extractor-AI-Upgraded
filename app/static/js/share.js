// "Copy link" buttons in clip lists: copy the address of the clip's listening page.

document.querySelectorAll('.share-btn').forEach((button) => {
  button.addEventListener('click', async () => {
    const url = button.dataset.url;

    try {
      await navigator.clipboard.writeText(url);
    } catch (error) {
      // The Clipboard API only works on HTTPS or localhost, so fall back to the old way
      const field = document.createElement('textarea');
      field.value = url;
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }

    button.textContent = 'Link copied';
    setTimeout(() => {
      button.textContent = 'Copy link';
    }, 2000);
  });
});
