class Component extends SitePage {
constructor(props) { super(props); this.state = { open: false, sent: false }; }
jump(y) { return (e) => { const t = document.getElementById(y); if (!t) return; if (e && e.preventDefault) e.preventDefault(); const h = document.querySelector('header'); const d = t.getBoundingClientRect().top - (h ? h.offsetHeight : 80) - 16; let p = t.parentElement; while (p && !(p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement; (p || window).scrollBy({ top: d }); }; }
componentDidMount() { this.warm(); }
renderVals() {
return { y2026: this.jump('y2026'), y2025: this.jump('y2025'), y2024: this.jump('y2024'), y2023: this.jump('y2023'), y2022: this.jump('y2022'), y2021: this.jump('y2021'), y2020: this.jump('y2020'), open: this.state.open, menuLabel: this.state.open ? 'Close' : 'Menu', more: !!this.state.more, tmore: () => this.setState({ more: !this.state.more }), esc: (e) => { if (e.key === 'Escape' && (this.state.open || this.state.more)) this.setState({ open: false, more: false }); }, toggle: () => this.setState({ open: !this.state.open }), sent: this.state.sent, send: (e) => { if (e && e.preventDefault) e.preventDefault(); this.setState({ sent: true }); } };
}
}
SitePage.start(Component);
