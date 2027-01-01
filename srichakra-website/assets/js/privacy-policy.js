class Component extends SitePage {
constructor(props) { super(props); this.state = { open: false, sent: false }; }
jump(y) { return (e) => { const t = document.getElementById(y); if (!t) return; if (e && e.preventDefault) e.preventDefault(); const h = document.querySelector('header'); const d = t.getBoundingClientRect().top - (h ? h.offsetHeight : 80) - 16; let p = t.parentElement; while (p && !(p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement; (p || window).scrollBy({ top: d }); }; }
componentDidMount() { this.warm(); }
renderVals() {
return { p0: this.jump('p0'), p1: this.jump('p1'), p2: this.jump('p2'), p3: this.jump('p3'), p4: this.jump('p4'), p5: this.jump('p5'), p6: this.jump('p6'), open: this.state.open, menuLabel: this.state.open ? 'Close' : 'Menu', more: !!this.state.more, tmore: () => this.setState({ more: !this.state.more }), esc: (e) => { if (e.key === 'Escape' && (this.state.open || this.state.more)) this.setState({ open: false, more: false }); }, toggle: () => this.setState({ open: !this.state.open }), sent: this.state.sent, send: (e) => { if (e && e.preventDefault) e.preventDefault(); this.setState({ sent: true }); } };
}
}
SitePage.start(Component);
