// Interface de toque para Blockbench (GPL-3.0-or-later)
(function () {
  const botoes = [
    ['Desfazer', () => Undo.undo()],
    ['Refazer', () => Undo.redo()],
    ['Mover', () => BarItems.move_tool.select()],
    ['Escalar', () => BarItems.resize_tool.select()],
    ['Girar', () => BarItems.rotate_tool.select()],
    ['Pintar', () => BarItems.brush_tool.select()],
    ['+ Cubo', () => BarItems.add_cube.trigger()],
    ['Duplicar', () => BarItems.duplicate.trigger()]
  ];

  function criarBarra() {
    const css = document.createElement('style');
    css.textContent = `
      #toque{position:fixed;left:0;right:0;bottom:env(safe-area-inset-bottom,0px);z-index:20;
        display:flex;gap:6px;padding:6px;overflow-x:auto;background:var(--color-back)}
      #toque button{flex:0 0 auto;min-width:72px;height:52px;margin:0;font-size:14px}
      #toque.fechado button:not(:first-child){display:none}
      #toque.fechado{right:auto;background:none}`;
    document.head.append(css);
    const barra = document.createElement('div');
    barra.id = 'toque';
    const add = (nome, acao) => {
      const b = document.createElement('button');
      b.textContent = nome;
      b.onclick = () => {
        try { acao(); }
        catch (e) { Blockbench.showQuickMessage('Abra um modelo primeiro'); }
      };
      barra.append(b);
    };
    add('☰', () => barra.classList.toggle('fechado'));
    botoes.forEach(([n, a]) => add(n, a));
    document.body.append(barra);
  }

  // O WebView não baixa arquivos sozinho: salva e abre "Compartilhar"
  function corrigirExportacao() {
    const { Filesystem, Share } = window.Capacitor?.Plugins || {};
    if (!Filesystem || !Share) return;
    const base64 = blob => new Promise((ok, erro) => {
      const r = new FileReader();
      r.onload = () => ok(r.result.split(',')[1]);
      r.onerror = erro;
      r.readAsDataURL(blob);
    });
    Blockbench.export = async function (op, cb) {
      try {
        let nome = op.name || 'modelo';
        const ext = op.extensions?.[0];
        if (ext && !nome.endsWith('.' + ext)) nome += '.' + ext;
        let c = op.content;
        if (typeof c === 'string' && c.startsWith('data:')) c = await (await fetch(c)).blob();
        const dados = { path: nome, directory: 'CACHE' };
        if (typeof c === 'string') Object.assign(dados, { data: c, encoding: 'utf8' });
        else dados.data = await base64(new Blob([c]));
        const { uri } = await Filesystem.writeFile(dados);
        await Share.share({ files: [uri] });
        cb?.(nome);
      } catch (e) {
        Blockbench.showQuickMessage('Não foi possível exportar');
      }
    };
  }

  const espera = setInterval(() => {
    if (window.Blockbench && window.BarItems?.move_tool) {
      clearInterval(espera);
      criarBarra();
      corrigirExportacao();
    }
  }, 500);
})();
