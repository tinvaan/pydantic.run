# Pydantic.run Embedding Guide

This guide explains how to embed the pydantic.run Python editor in external webpages.

## Quick Start

### Method 1: Using the JavaScript Library (Recommended)

```html
<!DOCTYPE html>
<html>
<head>
    <title>My Page with Pydantic Editor</title>
</head>
<body>
    <!-- Container for the editor -->
    <div id="pydantic-editor"></div>

    <!-- Include the embed library -->
    <script src="https://pydantic.run/embed.js"></script>

    <!-- Initialize the editor -->
    <script>
        const editor = PydanticRun.embed('#pydantic-editor', {
            height: '500px',
            initialCode: 'print("Hello, World!")'
        });
    </script>
</body>
</html>
```

### Method 2: Direct Iframe Embedding

```html
<iframe 
    src="https://pydantic.run/embed.html"
    width="100%" 
    height="500"
    frameborder="0">
</iframe>
```

## Configuration Options

### JavaScript Library Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `baseUrl` | string | '<https://pydantic.run>' | Base URL of the pydantic.run server |
| `height` | string | '600px' | Height of the editor |
| `width` | string | '100%' | Width of the editor |
| `hideHeader` | boolean | false | Hide the pydantic.run header |
| `hideVersions` | boolean | false | Hide Python/Pyodide version info |
| `hideButtons` | boolean | false | Hide Save/Fork/Run buttons |
| `autoRun` | boolean | false | Automatically run code on load |
| `theme` | string | 'dark' | Editor theme ('dark' or 'light') |
| `initialCode` | string | '' | Initial code to display |
| `readOnly` | boolean | false | Make editor read-only |
| `toggleConsole` | boolean | false | Hide output panel initially, show on run, with toggle button to show/hide |
| `onReady` | function | null | Callback when editor is ready |
| `onOutput` | function | null | Callback for output updates |
| `onComplete` | function | null | Callback when execution completes |
| `onCode` | function | null | Callback when code is retrieved |

### URL Parameters (for iframe)

When using direct iframe embedding, you can pass configuration via URL parameters:

```html
<iframe src="https://pydantic.run/embed.html?hideHeader=true&autoRun=true&code=print(%22Hello%22)"></iframe>
```

Available parameters:

* `hideHeader` - Hide the header (true/false)
* `hideVersions` - Hide version info (true/false)
* `hideButtons` - Hide buttons (true/false)
* `autoRun` - Auto-run on load (true/false)
* `theme` - Editor theme (dark/light)
* `height` - Editor height
* `readOnly` - Read-only mode (true/false)
* `toggleConsole` - Hide output initially with toggle button (true/false)
* `code` - Initial code (URL encoded)

## API Methods

When using the JavaScript library, you have access to these methods:

### `run(files)`

Run the code in the editor.

```javascript
editor.run();
// Or with custom files:
editor.run([
    { name: 'main.py', content: 'print("Hello")', activeIndex: 1 }
]);
```

### `setCode(code)`

Set the editor content programmatically.

```javascript
editor.setCode('print("New code")');
```

### `getCode()`

Get the current editor content (triggers `onCode` callback).

```javascript
editor.getCode();
```

### `destroy()`

Clean up and remove the editor.

```javascript
editor.destroy();
```

## Event Callbacks

### onReady

Called when the editor is fully loaded and ready.

```javascript
onReady: function() {
    console.log('Editor is ready!');
}
```

### onOutput

Called whenever there's new output from code execution.

```javascript
onOutput: function(output) {
    console.log('Output:', output);
}
```

### onComplete

Called when code execution completes.

```javascript
onComplete: function(finalOutput) {
    console.log('Execution complete:', finalOutput);
}
```

### onCode

Called when code is retrieved via `getCode()`.

```javascript
onCode: function(code) {
    console.log('Current code:', code);
}
```

## Advanced Examples

### Minimal Read-Only Editor

```javascript
const viewer = PydanticRun.embed('#viewer', {
    readOnly: true,
    hideButtons: true,
    hideHeader: true,
    autoRun: true,
    initialCode: 'print("This is read-only")'
});
```

### Interactive Tutorial

```javascript
const tutorial = PydanticRun.embed('#tutorial', {
    height: '400px',
    initialCode: '# Try modifying this code\nx = 5\ny = 10\nprint(f"x + y = {x + y}")',
    onComplete: function(output) {
        if (output.includes("15")) {
            alert("Correct! You can move to the next lesson.");
        }
    }
});
```

### Custom Theme Integration

```javascript
const editor = PydanticRun.embed('#editor', {
    theme: 'light',
    hideHeader: true,
    onReady: function() {
        // Apply your own styling to the iframe
        const iframe = document.querySelector('#editor iframe');
        iframe.style.borderRadius = '10px';
        iframe.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
    }
});
```

## Cross-Origin Communication

The embed system uses `postMessage` for secure cross-origin communication. The following message types are supported:

### Messages from Parent to Embed

* `pydantic-run:run` - Execute code
* `pydantic-run:setCode` - Set editor content
* `pydantic-run:getCode` - Get current code

### Messages from Embed to Parent

* `pydantic-run:ready` - Editor is ready
* `pydantic-run:output` - New output available
* `pydantic-run:complete` - Execution complete
* `pydantic-run:code` - Current code content

## Security Considerations

1. The editor runs Python code in the browser using Pyodide (WebAssembly)
2. Code execution is sandboxed within the browser environment
3. No server-side execution occurs for embedded editors
4. Network access from Python code is limited by browser security policies
5. File system access is virtualized and isolated

## Mobile Support

The embedded editor is fully responsive and optimized for mobile devices:

### Mobile Features:
* **Sticky footer** - Run and toggle buttons always accessible at bottom
* **Responsive layout** - Vertical stacking on portrait, side-by-side on landscape
* **Touch optimized** - Larger touch targets for mobile interaction
* **Scroll indicators** - Visual hints when buttons are off-screen
* **Smart sizing** - Automatic adjustment for different screen sizes

### Responsive Breakpoints:
* **Mobile**: ≤768px - Vertical layout, sticky footer, scroll hints
* **Small screens**: ≤480px - Compact UI, smaller fonts
* **Landscape mobile**: Horizontal layout with split view
* **Tablet/Desktop**: >768px - Standard side-by-side layout

## Browser Support

The embedded editor requires:

* Modern browsers with WebAssembly support
* JavaScript enabled
* Sufficient memory for Pyodide runtime (~50MB)

Tested on:

* Chrome/Edge 90+
* Firefox 89+
* Safari 14.1+ (iOS Safari included)
* Mobile Chrome/Firefox

## Examples

Check out the `/examples` directory for complete working examples:

* `embed-basic.html` - Simple embedding example
* `embed-advanced.html` - Advanced features and API usage
* `embed-iframe-direct.html` - Direct iframe embedding

## Troubleshooting

### Editor not loading

* Check console for errors
* Verify the `baseUrl` is correct
* Ensure your site allows iframe embedding

### Code not running

* Check if Pyodide has finished loading (wait for `onReady`)
* Verify syntax errors in Python code
* Check browser console for detailed error messages

### Cross-origin issues

* Ensure proper CORS headers if self-hosting
* Use the provided CDN URL for hassle-free embedding

## License

The embed library is provided under the same license as pydantic.run. See the main repository for details.
