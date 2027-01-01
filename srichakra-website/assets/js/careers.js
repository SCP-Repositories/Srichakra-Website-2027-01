class Component extends SitePage {
constructor(props) { super(props); this.state = { open: false, sent: false }; }
componentDidMount() { this.warm(); }
renderVals() {
return { ccv: this.state.ccv || '+91', setcc: (e) => this.setState({ ccv: e.target.value }), pick: (e) => { const f = document.getElementById('po'); if (f) f.value = e.currentTarget.getAttribute('data-role'); }, open: this.state.open, menuLabel: this.state.open ? 'Close' : 'Menu', more: !!this.state.more, tmore: () => this.setState({ more: !this.state.more }), esc: (e) => { if (e.key === 'Escape' && (this.state.open || this.state.more)) this.setState({ open: false, more: false }); }, toggle: () => this.setState({ open: !this.state.open }), sent: this.state.sent, send: (e) => { if (e && e.preventDefault) e.preventDefault(); this.setState({ sent: true }); } };
}
}
SitePage.start(Component);
