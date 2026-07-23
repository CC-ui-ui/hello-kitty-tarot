/** Save result as image — requires html2canvas (P1) */

async function saveResultAsImage(containerEl) {
  if (typeof html2canvas === 'undefined') {
    showToast('保存图片功能即将上线，敬请期待～');
    return false;
  }

  try {
    const canvas = await html2canvas(containerEl, {
      backgroundColor: '#FFF0F5',
      scale: 2,
    });
    const link = document.createElement('a');
    link.download = `kitty-tarot-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('图片已保存 ✨');
    return true;
  } catch {
    showToast('保存失败，请稍后再试');
    return false;
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), 2500);
}
