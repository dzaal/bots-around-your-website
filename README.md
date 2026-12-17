# Bots around your website

Every visitor and every bot on your website is a figure. Good bots and people come in, bad bots bounce off.

![Version 0.1.0](docs/preview.png)

Version 0.1.0: 2D, two rings with smileys and square heads.

```html
<div id="orbit"></div>
<script src="bots-orbit.js"></script>
<script>
  BotsOrbit.draw(document.getElementById('orbit'), { site: 'shop.example', figures: [{ kind: 'visitors', requests: 4 }, { kind: 'tool', requests: 60, blocked: true }] });
</script>
```

Try it: `npx serve` in this folder, then open the address it shows. The example data is in `data/`.
