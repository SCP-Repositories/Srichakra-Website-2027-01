class Component extends SitePage {
constructor(props) { super(props); this.state = { open: false, sent: false, post: -1 }; }
show(n) { return (e) => { if (e && e.preventDefault) e.preventDefault(); this.setState({ post: n }); setTimeout(() => { for (let m = document.querySelector('main'); m; m = m.parentElement) m.scrollTop = 0; window.scrollTo(0, 0); const h = document.querySelector('main h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }, 60); }; }
componentDidMount() { this.warm(); }
renderVals() {
return { list: this.state.post < 0, a0: this.state.post === 0, go0: this.show(0), a1: this.state.post === 1, go1: this.show(1), a2: this.state.post === 2, go2: this.show(2), a3: this.state.post === 3, go3: this.show(3), a4: this.state.post === 4, go4: this.show(4), back: this.show(-1), open: this.state.open, menuLabel: this.state.open ? 'Close' : 'Menu', more: !!this.state.more, tmore: () => this.setState({ more: !this.state.more }), esc: (e) => { if (e.key === 'Escape' && (this.state.open || this.state.more)) this.setState({ open: false, more: false }); }, toggle: () => this.setState({ open: !this.state.open }), sent: this.state.sent, send: (e) => { if (e && e.preventDefault) e.preventDefault(); this.setState({ sent: true }); } };
}
}
SitePage.start(Component);
