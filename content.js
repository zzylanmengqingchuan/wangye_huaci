// 网页划词分享卡片 - Content Script
// 监听文本选择和快捷键事件，动态创建分享卡片

class QuoteCardGenerator {
  constructor() {
    this.selectedText = '';
    this.currentCard = null;
    this.themes = [
      { name: 'dark', bg: '#1a1a1a', text: '#ffffff' },
      { name: 'blue', bg: '#1e3a8a', text: '#ffffff' },
      { name: 'lightblue', bg: '#0ea5e9', text: '#ffffff' },
      { name: 'orange', bg: '#ea580c', text: '#ffffff' },
      { name: 'light', bg: '#f8fafc', text: '#1f2937' }
    ];
    this.currentTheme = 0;
    // 连续按键检测
    this.keyPressCount = 0;
    this.keyPressTimer = null;
    this.keyPressTimeout = 1000; // 1秒内连续按键有效
    this.init();
  }

  init() {
    // 监听文本选择事件
    document.addEventListener('mouseup', this.handleTextSelection.bind(this));
    
    // 监听快捷键事件
    document.addEventListener('keydown', this.handleKeydown.bind(this));
    
    // 监听来自扩展的命令
    chrome.runtime.onMessage?.addListener((request, sender, sendResponse) => {
      if (request.action === 'create-card') {
        this.createCard();
      }
    });
  }

  // 处理文本选择事件（添加防抖处理）
  handleTextSelection(event) {
    // 清除之前的定时器
    if (this.selectionTimer) {
      clearTimeout(this.selectionTimer);
    }
    
    // 防抖处理，避免频繁触发
    this.selectionTimer = setTimeout(() => {
      try {
        const selection = window.getSelection();
        const text = selection.toString().trim();
        
        if (text.length > 0 && text.length <= 1000) { // 限制文本长度
          this.selectedText = text;
        }
      } catch (err) {
        console.error('文本选择处理失败:', err);
      }
    }, 100);
  }

  // 处理键盘事件
  handleKeydown(event) {
    // 连续四次按 C 键创建卡片
    if (event.key === 'c' || event.key === 'C') {
      // 如果不是在输入框中按键，才处理
      if (!this.isInInputElement(event.target)) {
        event.preventDefault();
        this.handleCKeyPress();
      }
    }
    
    // ESC 键关闭卡片
    if (event.key === 'Escape' && this.currentCard) {
      this.closeCard();
    }
  }

  // 检查是否在输入元素中
  isInInputElement(element) {
    const inputElements = ['INPUT', 'TEXTAREA', 'SELECT'];
    return inputElements.includes(element.tagName) || 
           element.contentEditable === 'true' ||
           element.isContentEditable;
  }

  // 处理连续按 C 键
  handleCKeyPress() {
    // 清除之前的定时器
    if (this.keyPressTimer) {
      clearTimeout(this.keyPressTimer);
    }

    // 增加按键计数
    this.keyPressCount++;

    // 如果达到4次，创建卡片
    if (this.keyPressCount >= 4) {
      this.createCard();
      this.resetKeyPressCount();
      return;
    }

    // 设置定时器，超时后重置计数
    this.keyPressTimer = setTimeout(() => {
      this.resetKeyPressCount();
    }, this.keyPressTimeout);

    // 显示提示信息
    this.showKeyPressHint();
  }

  // 重置按键计数
  resetKeyPressCount() {
    this.keyPressCount = 0;
    if (this.keyPressTimer) {
      clearTimeout(this.keyPressTimer);
      this.keyPressTimer = null;
    }
  }

  // 显示按键提示
  showKeyPressHint() {
    const remaining = 4 - this.keyPressCount;
    if (remaining > 0) {
      this.showToast(`再按 ${remaining} 次 C 键创建卡片`);
    }
  }

  // 创建分享卡片
  createCard() {
    try {
      if (!this.selectedText) {
        this.showToast('请先选择要分享的文字');
        return;
      }

      if (this.selectedText.length > 1000) {
        this.showToast('选择的文字过长，请选择较短的内容');
        return;
      }

      // 如果已有卡片，先关闭
      if (this.currentCard) {
        this.closeCard();
      }
    } catch (err) {
      console.error('创建卡片失败:', err);
      this.showToast('创建卡片失败，请重试');
      return;
    }

    // 创建卡片容器
    this.currentCard = this.createCardElement();
    document.body.appendChild(this.currentCard);

    // 添加动画效果
    setTimeout(() => {
      this.currentCard.classList.add('quote-card-show');
    }, 10);
  }

  // 创建卡片DOM元素
  createCardElement() {
    const overlay = document.createElement('div');
    overlay.className = 'quote-card-overlay';
    
    const card = document.createElement('div');
    card.className = 'quote-card';
    
    const theme = this.themes[this.currentTheme];
    card.style.backgroundColor = theme.bg;
    card.style.color = theme.text;

    card.innerHTML = `
      <div class="quote-card-header">
        <div class="quote-card-title">分享卡片</div>
        <button class="quote-card-close" title="关闭">×</button>
      </div>
      
      <div class="quote-card-content">
        <div class="quote-card-text" contenteditable="true">${this.escapeHtml(this.selectedText)}</div>
        <div class="quote-card-source">${window.location.hostname}</div>
      </div>
      
      <div class="quote-card-actions">
        <button class="quote-card-btn quote-card-random" title="随机主题">随机</button>
        <button class="quote-card-btn quote-card-copy" title="复制内容">复制</button>
        <button class="quote-card-btn quote-card-download" title="下载图片">下载</button>
      </div>
      
      <div class="quote-card-themes">
        ${this.themes.map((theme, index) => 
          `<div class="quote-card-theme ${index === this.currentTheme ? 'active' : ''}" 
                data-theme="${index}" 
                style="background-color: ${theme.bg}; border: 2px solid ${index === this.currentTheme ? '#fff' : 'transparent'}">
           </div>`
        ).join('')}
      </div>
    `;

    // 绑定事件
    this.bindCardEvents(card, overlay);
    
    overlay.appendChild(card);
    return overlay;
  }

  // 绑定卡片事件
  bindCardEvents(card, overlay) {
    // 关闭按钮
    card.querySelector('.quote-card-close').addEventListener('click', () => {
      this.closeCard();
    });

    // 点击遮罩关闭
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.closeCard();
      }
    });

    // 主题切换
    card.querySelectorAll('.quote-card-theme').forEach((themeBtn, index) => {
      themeBtn.addEventListener('click', () => {
        this.switchTheme(index);
      });
    });

    // 随机主题
    card.querySelector('.quote-card-random').addEventListener('click', () => {
      const randomIndex = Math.floor(Math.random() * this.themes.length);
      this.switchTheme(randomIndex);
    });

    // 复制功能
    card.querySelector('.quote-card-copy').addEventListener('click', () => {
      this.copyToClipboard();
    });

    // 下载功能
    card.querySelector('.quote-card-download').addEventListener('click', () => {
      this.downloadCard();
    });
  }

  // 切换主题
  switchTheme(themeIndex) {
    if (themeIndex === this.currentTheme) return;
    
    this.currentTheme = themeIndex;
    const theme = this.themes[themeIndex];
    const card = this.currentCard.querySelector('.quote-card');
    
    // 更新卡片样式
    card.style.backgroundColor = theme.bg;
    card.style.color = theme.text;
    
    // 更新主题选择器
    this.currentCard.querySelectorAll('.quote-card-theme').forEach((btn, index) => {
      btn.classList.toggle('active', index === themeIndex);
      btn.style.border = index === themeIndex ? '2px solid #fff' : '2px solid transparent';
    });
  }

  // 复制到剪贴板
  async copyToClipboard() {
    try {
      const textContent = this.currentCard.querySelector('.quote-card-text').textContent;
      await navigator.clipboard.writeText(textContent);
      this.showToast('内容已复制到剪贴板');
    } catch (err) {
      console.error('复制失败:', err);
      this.showToast('复制失败，请手动复制');
    }
  }

  // 下载卡片为图片
  downloadCard() {
    const card = this.currentCard.querySelector('.quote-card');
    
    // 创建canvas
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // 设置canvas尺寸
    const cardRect = card.getBoundingClientRect();
    canvas.width = cardRect.width * 2; // 高分辨率
    canvas.height = cardRect.height * 2;
    ctx.scale(2, 2);
    
    // 绘制卡片背景
    const theme = this.themes[this.currentTheme];
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, cardRect.width, cardRect.height);
    
    // 绘制文本
    ctx.fillStyle = theme.text;
    ctx.font = '18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    
    const text = this.currentCard.querySelector('.quote-card-text').textContent;
    const lines = this.wrapText(ctx, text, cardRect.width - 60);
    
    lines.forEach((line, index) => {
      ctx.fillText(line, 30, 80 + index * 25);
    });
    
    // 绘制来源
    ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = theme.text + '80'; // 半透明
    ctx.fillText(window.location.hostname, 30, cardRect.height - 30);
    
    // 下载图片
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quote-card-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('卡片已下载');
    });
  }

  // 文本换行处理
  wrapText(ctx, text, maxWidth) {
    const words = text.split('');
    const lines = [];
    let currentLine = '';
    
    for (let i = 0; i < words.length; i++) {
      const testLine = currentLine + words[i];
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && currentLine !== '') {
        lines.push(currentLine);
        currentLine = words[i];
      } else {
        currentLine = testLine;
      }
    }
    lines.push(currentLine);
    return lines;
  }

  // 关闭卡片
  closeCard() {
    if (!this.currentCard) return;
    
    this.currentCard.classList.add('quote-card-hide');
    setTimeout(() => {
      if (this.currentCard && this.currentCard.parentNode) {
        this.currentCard.parentNode.removeChild(this.currentCard);
      }
      this.currentCard = null;
    }, 300);
  }

  // 显示提示消息
  showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'quote-card-toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add('quote-card-toast-show');
    }, 10);
    
    setTimeout(() => {
      toast.classList.remove('quote-card-toast-show');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 2000);
  }

  // HTML转义
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// 初始化插件
if (typeof window !== 'undefined') {
  new QuoteCardGenerator();
}