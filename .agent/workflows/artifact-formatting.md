---
description: Quick reference for embedding images and media in Antigravity artifacts
---

# Artifact Formatting Reference

Use this when embedding images, videos, or other media in artifact files (walkthrough.md, implementation_plan.md, task.md, etc.).

## Image Embedding

### Correct Format (Windows)
Use `file:///` protocol with forward slashes:

```markdown
![Description of image](file:///C:/Users/RZ1/.gemini/antigravity/brain/conversation-id/image.png)
```

### Common Mistakes to Avoid

❌ **Don't use backslashes:**
```markdown
![Image](file:///C:\Users\RZ1\path\to\image.png)
```

❌ **Don't use relative paths:**
```markdown
![Image](./image.png)
![Image](image.png)
```

❌ **Don't use absolute paths without file:// protocol:**
```markdown
![Image](/C:/Users/RZ1/path/to/image.png)
```

### Handling Lint Warnings

You may see warnings like:
- "image path must be absolute (start with /)"
- "image path must be within artifact directory"

**These are cosmetic warnings - IGNORE THEM.**

The `file:///` format works correctly despite the warnings. Don't waste time trying different path formats.

---

## Carousel (Multiple Images)

Use four backticks with `carousel` language identifier:

````markdown
````carousel
![First screenshot](file:///C:/path/to/screenshot1.png)
<!-- slide -->
![Second screenshot](file:///C:/path/to/screenshot2.png)
<!-- slide -->
![Third screenshot](file:///C:/path/to/screenshot3.png)
````
````

**Use carousels for:**
- Before/after comparisons
- Sequential screenshots
- Multiple related images

---

## Videos (Browser Recordings)

Browser subagent automatically saves recordings as `.webp` files:

```markdown
![Recording description](file:///C:/Users/RZ1/.gemini/antigravity/brain/conversation-id/recording_name.webp)
```

---

## File Links (Not Images)

For linking to files without embedding:

```markdown
See [filename.ts](file:///C:/Users/RZ1/Documents/Project/filename.ts) for implementation.
```

**Don't use backticks around link text** - it breaks the link:
- ✅ `[filename.ts](file://...)` 
- ❌ `` [`filename.ts`](file://...) ``

---

## Quick Checklist

When embedding media in artifacts:
- [ ] Use `file:///` protocol
- [ ] Use forward slashes (`/`), not backslashes (`\`)
- [ ] Use absolute paths
- [ ] Ignore lint warnings about path format
- [ ] Test that image appears in artifact viewer

---

## Example Walkthrough with Images

```markdown
# Walkthrough: Feature X

## What Was Built

I implemented feature X with the following UI changes:

![New feature UI](file:///C:/Users/RZ1/.gemini/antigravity/brain/abc123/feature-screenshot.png)

## Testing Evidence

````carousel
![Test passing](file:///C:/path/to/test-pass.png)
<!-- slide -->
![Browser recording](file:///C:/path/to/demo.webp)
````

## Verification

All tests passed. See [test file](file:///C:/path/to/test.spec.ts) for details.
```

---

## When to Use This Workflow

- You're about to embed an image in an artifact
- You see lint warnings about image paths
- You're unsure about the correct path format
- You need to create a carousel
