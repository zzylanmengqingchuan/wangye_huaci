// 网页划词分享卡片 - Content Script
// 监听文本选择和快捷键事件，动态创建分享卡片

class QuoteCardGenerator {
  constructor() {
    this.selectedText = '';
    this.currentCard = null;
    this.themes = [
      { 
        name: '深海蓝', 
        bg: 'linear-gradient(145deg, #2c3e50 0%, #34495e 50%, #2c3e50 100%)', 
        text: '#ecf0f1',
        color: '#3498db'
      },
      { 
        name: '森林绿', 
        bg: 'linear-gradient(145deg, #27ae60 0%, #2ecc71 50%, #27ae60 100%)', 
        text: '#ffffff',
        color: '#27ae60'
      },
      { 
        name: '紫罗兰', 
        bg: 'linear-gradient(145deg, #8e44ad 0%, #9b59b6 50%, #8e44ad 100%)', 
        text: '#ffffff',
        color: '#9b59b6'
      },
      { 
        name: '玫瑰红', 
        bg: 'linear-gradient(145deg, #e74c3c 0%, #c0392b 50%, #e74c3c 100%)', 
        text: '#ffffff',
        color: '#e74c3c'
      },
      { 
        name: '日落橙', 
        bg: 'linear-gradient(145deg, #f39c12 0%, #e67e22 50%, #d35400 100%)', 
        text: '#ffffff',
        color: '#f39c12'
      },
      { 
        name: '青瓷色', 
        bg: 'linear-gradient(145deg, #16a085 0%, #1abc9c 50%, #16a085 100%)', 
        text: '#ffffff',
        color: '#1abc9c'
      },
      { 
        name: '极光紫', 
        bg: 'linear-gradient(145deg, #667eea 0%, #764ba2 50%, #667eea 100%)', 
        text: '#ffffff',
        color: '#667eea'
      },
      { 
        name: '樱花粉', 
        bg: 'linear-gradient(145deg, #f093fb 0%, #f5576c 50%, #f093fb 100%)', 
        text: '#ffffff',
        color: '#f093fb'
      },
      { 
        name: '象牙白', 
        bg: 'linear-gradient(145deg, #ecf0f1 0%, #bdc3c7 50%, #ecf0f1 100%)', 
        text: '#2c3e50',
        color: '#95a5a6'
      }
    ];
    this.currentTheme = 0;
    // 连续按键检测
    this.keyPressCount = 0;
    this.keyPressTimer = null;
    this.keyPressTimeout = 1000; // 1秒内连续按键有效
    this.init();
  }

  init() {
    console.log('🚀 QuoteCardGenerator 插件初始化开始');
    
    // 注入CSS样式
    this.injectStyles();
    console.log('✅ CSS样式已注入');
    
    // 监听文本选择事件
    document.addEventListener('mouseup', this.handleTextSelection.bind(this));
    console.log('✅ 文本选择事件监听器已绑定');
    
    // 监听快捷键事件
    document.addEventListener('keydown', this.handleKeydown.bind(this));
    console.log('✅ 键盘事件监听器已绑定');
    
    // 监听来自扩展的命令
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'create-card') {
          this.createCard();
        }
      });
      console.log('✅ Chrome扩展消息监听器已绑定');
    }
    
    console.log('🎉 QuoteCardGenerator 插件初始化完成');
  }

  // 注入CSS样式
  injectStyles() {
    if (document.getElementById('quote-card-styles')) {
      return; // 样式已存在
    }

    const style = document.createElement('style');
    style.id = 'quote-card-styles';
    style.textContent = `
      /* 卡片遮罩层 */
      .quote-card-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, rgba(0, 0, 0, 0.8) 0%, rgba(44, 62, 80, 0.9) 100%);
        backdrop-filter: blur(10px);
        z-index: 10000;
        display: flex;
        justify-content: center;
        align-items: center;
        opacity: 0;
        transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
      }

      .quote-card-overlay.quote-card-show {
        opacity: 1;
      }

      .quote-card-overlay.quote-card-hide {
        opacity: 0;
      }

      /* 主卡片容器 */
      .quote-card {
        background: linear-gradient(145deg, #2c3e50 0%, #34495e 50%, #2c3e50 100%);
        color: #ecf0f1;
        border-radius: 24px;
        padding: 48px 40px 40px;
        max-width: 520px;
        width: 90%;
        position: relative;
        box-shadow: 
          0 25px 80px rgba(0, 0, 0, 0.4),
          0 0 0 1px rgba(255, 255, 255, 0.1),
          inset 0 1px 0 rgba(255, 255, 255, 0.1);
        transform: scale(0.85) translateY(30px) rotateY(20deg);
        transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        overflow: hidden;
        opacity: 0;
        animation: cardAppear 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      }

      @keyframes cardAppear {
        0% {
          opacity: 0;
          transform: scale(0.8) translateY(50px) rotateY(20deg);
        }
        50% {
          opacity: 0.8;
          transform: scale(0.95) translateY(10px) rotateY(5deg);
        }
        100% {
          opacity: 1;
          transform: scale(1) translateY(0) rotateY(0deg);
        }
      }

      .quote-card::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
      }

      .quote-card-overlay.quote-card-show .quote-card {
        transform: scale(1) translateY(0) rotateY(0deg);
        opacity: 1;
      }

      /* 关闭按钮 */
      .quote-card-close {
        position: absolute;
        top: 16px;
        right: 20px;
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: #bdc3c7;
        font-size: 20px;
        cursor: pointer;
        padding: 8px;
        border-radius: 50%;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
        backdrop-filter: blur(10px);
      }

      .quote-card-close:hover {
        background: rgba(231, 76, 60, 0.2);
        color: #e74c3c;
        transform: scale(1.1) rotate(90deg);
      }

      /* 卡片头部 */
      .quote-card-header {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 24px;
        padding-bottom: 16px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }

      .quote-card-icon {
        font-size: 24px;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
      }

      .quote-card-title {
        font-size: 18px;
        font-weight: 600;
        color: rgba(255, 255, 255, 0.9);
        letter-spacing: 0.5px;
      }

      /* 卡片内容区域 */
      .quote-card-content {
        margin-bottom: 32px;
        position: relative;
      }

      .quote-card-quote-mark {
        position: absolute;
        top: -8px;
        left: 8px;
        font-size: 48px;
        color: rgba(255, 255, 255, 0.2);
        font-family: Georgia, serif;
        line-height: 1;
        z-index: 1;
      }

      .quote-card-text {
        font-size: 18px;
        line-height: 1.7;
        margin: 0;
        padding: 28px 24px;
        background: linear-gradient(145deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03));
        border-radius: 16px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        min-height: 80px;
        outline: none;
        transition: all 0.3s ease;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
        position: relative;
        overflow: hidden;
      }

      .quote-card-text::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 4px;
        background: linear-gradient(180deg, #3498db, #2ecc71);
        border-radius: 0 2px 2px 0;
      }

      .quote-card-text:focus {
        background: linear-gradient(145deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.06));
        border-color: rgba(52, 152, 219, 0.5);
        box-shadow: 
          0 0 0 3px rgba(52, 152, 219, 0.15),
          inset 0 1px 0 rgba(255, 255, 255, 0.1);
        transform: translateY(-1px);
      }

      .quote-card-source {
        margin-top: 16px;
        font-size: 14px;
        color: rgba(255, 255, 255, 0.6);
        text-align: right;
        font-style: italic;
        font-weight: 300;
      }

      /* 主题选择器 */
      .quote-card-themes {
        margin-bottom: 32px;
        padding: 20px;
        background: rgba(255, 255, 255, 0.03);
        border-radius: 20px;
        border: 1px solid rgba(255, 255, 255, 0.08);
      }

      .quote-card-themes-label {
        font-size: 14px;
        color: rgba(255, 255, 255, 0.7);
        text-align: center;
        margin-bottom: 16px;
        font-weight: 500;
        letter-spacing: 0.5px;
      }

      .quote-card-themes-grid {
        display: flex;
        gap: 16px;
        justify-content: center;
        flex-wrap: wrap;
      }

      .quote-card-theme {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 3px solid transparent;
        cursor: pointer;
        transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        position: relative;
        box-shadow: 
          0 4px 12px rgba(0, 0, 0, 0.2),
          inset 0 1px 0 rgba(255, 255, 255, 0.2);
        overflow: hidden;
      }

      .quote-card-theme::before {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        width: 0;
        height: 0;
        background: rgba(255, 255, 255, 0.3);
        border-radius: 50%;
        transform: translate(-50%, -50%);
        transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .quote-card-theme:hover::before {
        width: 120%;
        height: 120%;
      }

      .quote-card-theme:hover {
        transform: scale(1.2) translateY(-2px) rotate(5deg);
        box-shadow: 
          0 10px 30px rgba(0, 0, 0, 0.4),
          inset 0 1px 0 rgba(255, 255, 255, 0.3);
        border-color: rgba(255, 255, 255, 0.5);
      }

      .quote-card-theme.active {
        border-color: #fff;
        transform: scale(1.15) translateY(-3px);
        box-shadow: 
          0 0 0 3px rgba(255, 255, 255, 0.3),
          0 12px 25px rgba(0, 0, 0, 0.4),
          inset 0 1px 0 rgba(255, 255, 255, 0.4);
        animation: themeActive 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .quote-card-theme.active::before {
        width: 100%;
        height: 100%;
      }

      @keyframes themeActive {
        0% {
          transform: scale(1) translateY(0) rotate(0deg);
        }
        50% {
          transform: scale(1.3) translateY(-5px) rotate(10deg);
        }
        100% {
          transform: scale(1.15) translateY(-3px) rotate(0deg);
        }
      }

      /* 主题颜色由JavaScript动态设置 */

      /* 操作按钮区域 */
      .quote-card-actions {
        display: flex;
        gap: 20px;
        justify-content: center;
        margin-top: 8px;
      }

      .quote-card-btn {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
        padding: 16px 32px;
        border-radius: 20px;
        cursor: pointer;
        font-size: 16px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 140px;
        justify-content: center;
        transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        box-shadow: 
          0 10px 40px rgba(102, 126, 234, 0.4),
          inset 0 1px 0 rgba(255, 255, 255, 0.2);
        position: relative;
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        letter-spacing: 0.8px;
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      .quote-card-btn::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
        transition: left 0.6s ease;
      }

      .quote-card-btn:hover::before {
        left: 100%;
      }

      .quote-card-btn::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        width: 0;
        height: 0;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 50%;
        transform: translate(-50%, -50%);
        transition: width 0.6s, height 0.6s;
      }

      .quote-card-btn:active::after {
        width: 300px;
        height: 300px;
      }

      .quote-card-btn:hover {
        transform: translateY(-3px) scale(1.02);
        box-shadow: 
          0 15px 50px rgba(102, 126, 234, 0.5),
          inset 0 1px 0 rgba(255, 255, 255, 0.3);
      }

      .quote-card-btn:active {
        transform: translateY(-1px) scale(0.98);
      }

      .quote-card-btn.copy {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      }

      .quote-card-btn.download {
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        box-shadow: 
          0 10px 40px rgba(245, 87, 108, 0.4),
          inset 0 1px 0 rgba(255, 255, 255, 0.2);
      }

      .quote-card-btn.download:hover {
        box-shadow: 
          0 15px 50px rgba(245, 87, 108, 0.5),
          inset 0 1px 0 rgba(255, 255, 255, 0.3);
      }

      .quote-card-btn span {
        font-size: 18px;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
      }

      /* 主题样式 */
      .quote-card.theme-dark {
        background-color: #1a1a1a;
        color: #ffffff;
      }

      .quote-card.theme-blue {
        background-color: #1e3a8a;
        color: #ffffff;
      }

      .quote-card.theme-lightblue {
        background-color: #0ea5e9;
        color: #ffffff;
      }

      .quote-card.theme-orange {
        background-color: #ea580c;
        color: #ffffff;
      }

      .quote-card.theme-light {
        background-color: #f8fafc;
        color: #1f2937;
      }

      .quote-card.theme-light .quote-card-close {
        background: rgba(0, 0, 0, 0.1);
        color: #1f2937;
      }

      .quote-card.theme-light .quote-card-close:hover {
        background: rgba(0, 0, 0, 0.2);
      }

      .quote-card.theme-light .quote-card-text {
        background: rgba(0, 0, 0, 0.05);
        border-left-color: #3b82f6;
      }

      .quote-card.theme-light .quote-card-text:focus {
        background: rgba(0, 0, 0, 0.1);
      }

      /* 提示消息 */
      .quote-card-toast {
        position: fixed;
        top: 24px;
        right: 24px;
        background: linear-gradient(135deg, #2ecc71, #27ae60);
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 500;
        z-index: 10001;
        opacity: 0;
        transform: translateX(100%) scale(0.8);
        transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        box-shadow: 
          0 8px 25px rgba(46, 204, 113, 0.3),
          inset 0 1px 0 rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(10px);
      }

      .quote-card-toast.show {
        opacity: 1;
        transform: translateX(0) scale(1);
      }

      /* 响应式设计 */
      @media (max-width: 600px) {
        .quote-card {
          padding: 36px 24px 32px;
          margin: 16px;
          max-width: calc(100% - 32px);
        }
        
        .quote-card-text {
          font-size: 16px;
          padding: 24px 20px;
        }
        
        .quote-card-themes {
          gap: 12px;
          padding: 16px;
        }
        
        .quote-card-theme {
          width: 38px;
          height: 38px;
        }
        
        .quote-card-actions {
          flex-direction: column;
          gap: 12px;
        }
        
        .quote-card-btn {
          width: 100%;
          justify-content: center;
          padding: 16px 24px;
        }
      }

      /* 深色主题优化 */
      @media (prefers-color-scheme: dark) {
        .quote-card-overlay {
          background: linear-gradient(135deg, rgba(0, 0, 0, 0.9) 0%, rgba(44, 62, 80, 0.95) 100%);
        }
      }
    `;
    
    document.head.appendChild(style);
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
        
        console.log('📝 检测到文本选择:', text.length > 0 ? `"${text.substring(0, 50)}..."` : '(无文本)');
        
        if (text.length > 0 && text.length <= 1000) { // 限制文本长度
          this.selectedText = text;
          console.log('✅ 文本已保存，长度:', text.length);
        } else if (text.length > 1000) {
          console.log('⚠️ 文本过长，已忽略');
        }
      } catch (err) {
        console.error('❌ 文本选择处理失败:', err);
      }
    }, 100);
  }

  // 处理键盘事件
  handleKeydown(event) {
    console.log('🎹 检测到按键:', event.key, '当前计数:', this.keyPressCount);
    
    // 忽略在输入框中的按键
    if (this.isInInputElement(event.target)) {
      console.log('忽略输入元素中的按键');
      return;
    }
    
    // 连续四次按 C 键创建卡片
    if (event.key.toLowerCase() === 'c' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault(); // 防止默认行为
      console.log('🔤 处理C键按下，当前计数:', this.keyPressCount);
      this.handleCKeyPress();
    } else {
      // 按下其他键时重置计数
      this.resetKeyPressCount();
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
    console.log('📈 按键计数增加到:', this.keyPressCount);

    // 如果达到4次，创建卡片
    if (this.keyPressCount >= 4) {
      console.log('🎯 达到4次按键，创建卡片');
      this.createCard();
      this.resetKeyPressCount();
      return;
    }

    // 设置定时器，超时后重置计数（缩短超时时间到1秒）
    this.keyPressTimer = setTimeout(() => {
      console.log('⏰ 按键超时，重置计数');
      this.resetKeyPressCount();
    }, 1000); // 改为1秒超时

    // 显示提示信息
    this.showKeyPressHint();
  }

  // 重置按键计数
  resetKeyPressCount() {
    console.log('🔄 重置按键计数');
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
    console.log('🎯 开始创建卡片，当前选中文本:', this.selectedText);
    
    try {
      // 如果没有选中文字，使用默认文字
      if (!this.selectedText || this.selectedText.trim() === '') {
        console.log('📝 没有选中文本，使用默认文字');
        this.selectedText = '这是一个示例文字，您可以编辑这段内容来创建您的分享卡片。';
        this.showToast('使用默认文字创建卡片，您可以编辑内容');
      }

      if (this.selectedText.length > 1000) {
        console.log('❌ 文本过长，截取前1000字符');
        this.selectedText = this.selectedText.substring(0, 1000) + '...';
        this.showToast('文字过长已自动截取');
      }

      // 如果已有卡片，先关闭
      if (this.currentCard) {
        console.log('🔄 关闭现有卡片');
        this.closeCard();
      }

      console.log('🏗️ 开始创建卡片元素');
      // 创建卡片容器
      this.currentCard = this.createCardElement();
      document.body.appendChild(this.currentCard);
      console.log('✅ 卡片已添加到页面');

      // 添加动画效果
      setTimeout(() => {
        if (this.currentCard) {
          this.currentCard.classList.add('quote-card-show');
          console.log('✨ 卡片动画已启动');
        }
      }, 10);
      
    } catch (err) {
      console.error('❌ 创建卡片失败:', err);
      this.showToast('创建卡片失败，请重试');
      return;
    }
  }

  // 创建卡片DOM元素
  createCardElement() {
    const overlay = document.createElement('div');
    overlay.className = 'quote-card-overlay';
    
    const card = document.createElement('div');
    card.className = 'quote-card';
    
    const theme = this.themes[this.currentTheme];
    card.style.background = theme.bg;
    card.style.color = theme.text;

    card.innerHTML = `
        <button class="quote-card-close" title="关闭">×</button>
        
        <div class="quote-card-header">
          <div class="quote-card-icon">💬</div>
          <div class="quote-card-title">Learning Card</div>
        </div>
        
        <div class="quote-card-content">
          <div class="quote-card-quote-mark">"</div>
          <div class="quote-card-text" contenteditable="true">${this.escapeHtml(this.selectedText)}</div>
          <div class="quote-card-source">— ${window.location.hostname}</div>
        </div>
        
        <div class="quote-card-themes">
          <div class="quote-card-themes-label">选择主题</div>
          <div class="quote-card-themes-grid">
            ${this.themes.map((theme, index) => 
              `<div class="quote-card-theme ${index === this.currentTheme ? 'active' : ''}" 
                    data-theme="${index}" 
                    style="background: ${theme.bg};" 
                    title="${theme.name}"></div>`
            ).join('')}
          </div>
        </div>
        
        <div class="quote-card-actions">
          <button class="quote-card-btn copy" title="复制内容">
            <span>📋</span> 复制
          </button>
          <button class="quote-card-btn download" title="下载图片">
            <span>💾</span> 下载
          </button>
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

    // 复制功能
    const copyBtn = card.querySelector('.quote-card-btn.copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        this.copyToClipboard();
      });
    }

    // 下载功能
    const downloadBtn = card.querySelector('.quote-card-btn.download');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        this.downloadCard();
      });
    }
  }

  // 切换主题
  switchTheme(themeIndex) {
    if (themeIndex === this.currentTheme) return;
    
    this.currentTheme = themeIndex;
    const theme = this.themes[themeIndex];
    const card = this.currentCard.querySelector('.quote-card');
    
    // 更新卡片样式
    card.style.background = theme.bg;
    card.style.color = theme.text;
    
    // 更新主题选择器
    this.currentCard.querySelectorAll('.quote-card-theme').forEach((btn, index) => {
      btn.classList.toggle('active', index === themeIndex);
      btn.style.border = index === themeIndex ? '2px solid #fff' : '2px solid transparent';
    });
  }

  // 复制卡片图片到剪贴板
  async copyToClipboard() {
    try {
      const card = this.currentCard.querySelector('.quote-card');
      
      // 使用html2canvas将卡片转换为图片
      const canvas = await this.cardToCanvas(card);
      
      // 将canvas转换为blob
      canvas.toBlob(async (blob) => {
        try {
          // 复制图片到剪贴板
          await navigator.clipboard.write([
            new ClipboardItem({
              'image/png': blob
            })
          ]);
          this.showToast('卡片图片已复制到剪贴板');
        } catch (err) {
          console.error('复制图片失败:', err);
          this.showToast('复制失败，请尝试下载功能');
        }
      }, 'image/png', 0.95);
      
    } catch (err) {
      console.error('生成图片失败:', err);
      this.showToast('生成图片失败，请重试');
    }
  }

  // 将卡片转换为Canvas
  async cardToCanvas(cardElement) {
    return new Promise((resolve, reject) => {
      try {
        // 创建一个临时的卡片副本用于截图
        const tempCard = cardElement.cloneNode(true);
        
        // 移除按钮和主题选择器（只保留卡片内容）
        const actionsToRemove = tempCard.querySelector('.quote-card-actions');
        const themesToRemove = tempCard.querySelector('.quote-card-themes');
        const closeBtn = tempCard.querySelector('.quote-card-close');
        
        if (actionsToRemove) actionsToRemove.remove();
        if (themesToRemove) themesToRemove.remove();
        if (closeBtn) closeBtn.remove();
        
        // 调整样式以适合截图
        tempCard.style.position = 'absolute';
        tempCard.style.top = '-9999px';
        tempCard.style.left = '-9999px';
        tempCard.style.transform = 'none';
        tempCard.style.width = '480px';
        tempCard.style.minHeight = 'auto';
        tempCard.style.maxHeight = 'none';
        tempCard.style.overflow = 'visible';
        tempCard.style.animation = 'none';
        tempCard.style.transition = 'none';
        
        // 添加到页面
        document.body.appendChild(tempCard);
        
        // 等待一帧确保渲染完成
        requestAnimationFrame(() => {
          // 使用简单的canvas绘制方法
          this.drawCardToCanvas(tempCard).then(canvas => {
            document.body.removeChild(tempCard);
            resolve(canvas);
          }).catch(err => {
            document.body.removeChild(tempCard);
            reject(err);
          });
        });
        
      } catch (err) {
        reject(err);
      }
    });
  }

  // 绘制卡片到Canvas
  async drawCardToCanvas(cardElement) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // 设置高分辨率和抗锯齿
    const scale = 3; // 提高分辨率
    const rect = cardElement.getBoundingClientRect();
    
    // 先计算实际需要的高度
    const textElement = cardElement.querySelector('.quote-card-text');
    const text = textElement ? textElement.textContent : this.selectedText;
    
    // 临时设置字体来测量文本
    ctx.font = '18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const lines = this.wrapText(ctx, text, rect.width - 80);
    
    // 计算实际需要的高度
    const headerHeight = 120; // 头部区域高度
    const textStartY = 160;
    const lineHeight = 30;
    const bottomPadding = 80; // 底部来源信息和边距
    const actualHeight = Math.max(320, textStartY + lines.length * lineHeight + bottomPadding);
    
    // 设置Canvas尺寸
    canvas.width = rect.width * scale;
    canvas.height = actualHeight * scale;
    ctx.scale(scale, scale);
    
    // 启用文字抗锯齿
    ctx.textRenderingOptimization = 'optimizeQuality';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    // 获取当前主题
    const theme = this.themes[this.currentTheme];
    
    // 绘制背景渐变
    const gradient = ctx.createLinearGradient(0, 0, rect.width, actualHeight);
    
    // 解析渐变色 - 从CSS linear-gradient字符串中提取颜色
    const parseGradientColors = (gradientStr) => {
      // 匹配所有十六进制颜色代码
      const colorMatches = gradientStr.match(/#[0-9a-fA-F]{6}/g);
      if (colorMatches && colorMatches.length >= 2) {
        return {
          start: colorMatches[0],
          middle: colorMatches[1] || colorMatches[0],
          end: colorMatches[colorMatches.length - 1]
        };
      }
      // 默认颜色（不应该到达这里）
      return { start: '#667eea', middle: '#764ba2', end: '#667eea' };
    };
    
    if (theme.bg.includes('linear-gradient')) {
      const colors = parseGradientColors(theme.bg);
      gradient.addColorStop(0, colors.start);
      gradient.addColorStop(0.5, colors.middle);
      gradient.addColorStop(1, colors.end);
    } else {
      // 如果不是渐变，使用纯色
      gradient.addColorStop(0, theme.bg);
      gradient.addColorStop(1, theme.bg);
    }
    
    // 绘制圆角背景
    ctx.save();
    ctx.beginPath();
    this.drawRoundedRect(ctx, 0, 0, rect.width, actualHeight, 32);
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // 添加内阴影效果
    ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 10;
    ctx.fill();
    ctx.restore();
    
    // 绘制头部分割线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 90);
    ctx.lineTo(rect.width - 40, 90);
    ctx.stroke();
    
    // 绘制头部图标和标题
    ctx.fillStyle = theme.text;
    ctx.font = '24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('💬', 40, 65);
    
    ctx.fillStyle = theme.text;
    ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('Learning Card', 75, 65);
    
    // 绘制引用标记（带阴影）
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    // 使用主题文字颜色的半透明版本
    const textColor = theme.text;
    const rgbaQuote = textColor.startsWith('#') ? 
      `rgba(${parseInt(textColor.slice(1,3), 16)}, ${parseInt(textColor.slice(3,5), 16)}, ${parseInt(textColor.slice(5,7), 16)}, 0.3)` : 
      textColor.replace('rgb', 'rgba').replace(')', ', 0.3)');
    ctx.fillStyle = rgbaQuote;
    ctx.font = '48px Georgia, serif';
    ctx.fillText('"', 48, 140);
    ctx.restore();
    
    // 绘制主要文本（带阴影）
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = theme.text;
    ctx.font = '18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    
    const finalLines = this.wrapText(ctx, text, rect.width - 80);
    
    finalLines.forEach((line, index) => {
      ctx.fillText(line, 40, 160 + index * 30);
    });
    ctx.restore();
    
    // 绘制来源（带阴影）
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
    ctx.shadowBlur = 1;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;
    // 使用主题文字颜色的半透明版本
    const rgbaSource = textColor.startsWith('#') ? 
      `rgba(${parseInt(textColor.slice(1,3), 16)}, ${parseInt(textColor.slice(3,5), 16)}, ${parseInt(textColor.slice(5,7), 16)}, 0.7)` : 
      textColor.replace('rgb', 'rgba').replace(')', ', 0.7)');
    ctx.fillStyle = rgbaSource;
    ctx.font = 'italic 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`— ${window.location.hostname}`, rect.width - 40, actualHeight - 40);
    ctx.textAlign = 'left';
    ctx.restore();
    
    return canvas;
  }

  // 下载卡片为图片
  async downloadCard() {
    try {
      const card = this.currentCard.querySelector('.quote-card');
      const canvas = await this.cardToCanvas(card);
      
      // 下载图片
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quote-card-${Date.now()}.png`;
        a.click();
        URL.revokeObjectURL(url);
        this.showToast('卡片已下载');
      }, 'image/png', 0.95);
      
    } catch (err) {
      console.error('下载失败:', err);
      this.showToast('下载失败，请重试');
    }
  }

  // 绘制圆角矩形（兼容性方法）
  drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // 文本换行处理
  wrapText(ctx, text, maxWidth) {
    const lines = [];
    
    // 首先按段落分割（保持原有的换行结构）
    const paragraphs = text.split(/\n\s*\n/); // 分割段落（两个或多个换行符）
    
    paragraphs.forEach((paragraph, paragraphIndex) => {
      if (paragraphIndex > 0) {
        lines.push(''); // 段落间添加空行
      }
      
      // 处理段落内的单个换行
      const paragraphLines = paragraph.split('\n');
      
      paragraphLines.forEach((line, lineIndex) => {
        if (lineIndex > 0 && line.trim() !== '') {
          // 段落内的换行，不添加空行，但保持换行
        }
        
        if (line.trim() === '') {
          lines.push('');
          return;
        }
        
        // 按字符处理长行的自动换行
        const chars = line.split('');
        let currentLine = '';
        
        for (let i = 0; i < chars.length; i++) {
          const testLine = currentLine + chars[i];
          const metrics = ctx.measureText(testLine);
          
          if (metrics.width > maxWidth && currentLine !== '') {
            lines.push(currentLine);
            currentLine = chars[i];
          } else {
            currentLine = testLine;
          }
        }
        
        if (currentLine.trim() !== '') {
          lines.push(currentLine);
        }
      });
    });
    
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

// 将类暴露到全局作用域
if (typeof window !== 'undefined') {
  window.QuoteCardGenerator = QuoteCardGenerator;
  
  // 自动初始化插件
  console.log('🚀 开始自动初始化 QuoteCardGenerator');
  const generator = new QuoteCardGenerator();
  window.quoteCardGeneratorInstance = generator;
  console.log('✅ QuoteCardGenerator 已自动初始化并暴露到全局');
}