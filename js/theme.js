try { const t = localStorage.getItem('mkt-theme'); if (t) document.documentElement.dataset.theme = t; } catch { }
