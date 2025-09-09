/**
 * Pydantic.run Embed Library
 * Allows easy embedding of the pydantic.run editor in external websites
 */

(function(window) {
  'use strict';

  class PydanticRun {
    constructor(container, options = {}) {
      if (typeof container === 'string') {
        this.container = document.querySelector(container);
      } else {
        this.container = container;
      }

      if (!this.container) {
        throw new Error('Container element not found');
      }

      // Generate unique instance ID
      this.instanceId = 'pydantic-run-' + Math.random().toString(36).substr(2, 9);

      this.options = {
        baseUrl: options.baseUrl || 'https://pydantic.run',
        height: options.height || '600px',
        width: options.width || '100%',
        hideHeader: options.hideHeader || false,
        hideVersions: options.hideVersions || false,
        hideButtons: options.hideButtons || false,
        autoRun: options.autoRun || false,
        theme: options.theme || 'dark',
        initialCode: options.initialCode || '',
        readOnly: options.readOnly || false,
        toggleConsole: options.toggleConsole || false,
        onReady: options.onReady || null,
        onOutput: options.onOutput || null,
        onComplete: options.onComplete || null,
        onCode: options.onCode || null,
      };

      this.iframe = null;
      this.ready = false;
      this.messageQueue = [];
      this.messageHandler = null;

      this.init();
    }

    init() {
      // Build URL with parameters
      const params = new URLSearchParams({
        hideHeader: this.options.hideHeader.toString(),
        hideVersions: this.options.hideVersions.toString(),
        hideButtons: this.options.hideButtons.toString(),
        autoRun: this.options.autoRun.toString(),
        theme: this.options.theme,
        height: this.options.height,
        readOnly: this.options.readOnly.toString(),
        toggleConsole: this.options.toggleConsole.toString(),
        instanceId: this.instanceId, // Pass instance ID to iframe
      });

      if (this.options.initialCode) {
        params.append('code', encodeURIComponent(this.options.initialCode));
      }

      // Create iframe
      this.iframe = document.createElement('iframe');
      this.iframe.src = `${this.options.baseUrl}/src/embed/embed.html?${params.toString()}`;
      this.iframe.style.width = this.options.width;
      this.iframe.style.height = this.options.height;
      this.iframe.style.border = 'none';
      this.iframe.style.display = 'block';
      this.iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');

      // Clear container and append iframe
      this.container.innerHTML = '';
      this.container.appendChild(this.iframe);

      // Setup message listener
      this.setupMessageListener();
    }

    setupMessageListener() {
      // Store the handler so we can remove it later
      this.messageHandler = (event) => {
        // Verify origin if baseUrl is not localhost
        if (!this.options.baseUrl.includes('localhost') && 
            !event.origin.startsWith(this.options.baseUrl)) {
          return;
        }

        // Check if message is from our iframe instance
        if (event.data.instanceId !== this.instanceId) {
          return;
        }

        switch (event.data.type) {
          case 'pydantic-run:ready':
            this.ready = true;
            this.processMessageQueue();
            if (this.options.onReady) {
              this.options.onReady();
            }
            break;

          case 'pydantic-run:output':
            if (this.options.onOutput) {
              this.options.onOutput(event.data.output);
            }
            break;

          case 'pydantic-run:complete':
            if (this.options.onComplete) {
              this.options.onComplete(event.data.output);
            }
            break;

          case 'pydantic-run:code':
            if (this.options.onCode) {
              this.options.onCode(event.data.code);
            }
            break;
        }
      };

      window.addEventListener('message', this.messageHandler);
    }

    postMessage(message) {
      // Add instance ID to all outgoing messages
      const messageWithId = { ...message, instanceId: this.instanceId };
      if (this.ready) {
        this.iframe.contentWindow.postMessage(messageWithId, '*');
      } else {
        this.messageQueue.push(messageWithId);
      }
    }

    processMessageQueue() {
      while (this.messageQueue.length > 0) {
        const message = this.messageQueue.shift();
        this.iframe.contentWindow.postMessage(message, '*');
      }
    }

    // Public API methods
    run(files) {
      this.postMessage({
        type: 'pydantic-run:run',
        files: files || null
      });
    }

    setCode(code) {
      this.postMessage({
        type: 'pydantic-run:setCode',
        code: code
      });
    }

    getCode() {
      this.postMessage({
        type: 'pydantic-run:getCode'
      });
    }

    destroy() {
      // Remove event listener
      if (this.messageHandler) {
        window.removeEventListener('message', this.messageHandler);
        this.messageHandler = null;
      }

      if (this.iframe && this.iframe.parentNode) {
        this.iframe.parentNode.removeChild(this.iframe);
      }
      this.iframe = null;
      this.ready = false;
      this.messageQueue = [];
    }

    // Static method for quick embedding
    static embed(selector, options) {
      return new PydanticRun(selector, options);
    }
  }

  // Export to window
  window.PydanticRun = PydanticRun;

})(window);