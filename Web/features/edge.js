'use strict';
const edgePlans = [
  { term: '1 week', price: '$69.99' },
  { term: '1 month', price: '$119.99', popular: true, saving: 'Save 61%' },
];
function planButton(plan, index) {
  const badge = plan.popular ? '<i>Popular</i>' : '';
  const saving = plan.saving ? ` <em>${plan.saving}</em>` : '';
  return button('plan:' + index, `${badge}<b>${plan.term}</b><span>${plan.price}${saving}</span>`, {
    className: index === (modal.plan ?? 0) ? 'chosen' : '',
  });
}
// Keep the purchase tray stationary as the illustrated benefits change.
function edgeScene(kind) {
  const recap = kind === 'reconnect';
  return `<div class="benefit ${recap ? 'chance' : 'faster'}">
  <div class="campaign"></div>
  <div class="headline"><h1>${recap ? 'Second chances' : 'Faster discovery'}</h1><p>${recap ? 'More connections worth continuing.' : 'More of your type, recommended daily.'}</p></div>
  ${
    recap
      ? `<div class="goldFrame recapFrame"><div class="typingPanel"><b>${dot} Alex</b><p id="edgeRecap"></p><small><span>${icon('message', 8)} 3min ago</span><span>${icon('locate', 8)} New York</span></small></div></div>`
      : `<div class="goldFrame typeFrame"><div class="pickedFor">${icon('edgeStar', 12)} Picked for you</div><div class="reasons">${['Age', 'Position', 'Kinks'].map((t) => '<span>' + icon('check', 14) + t + '</span>').join('')}</div></div>`
  }
 </div>`;
}
dialogs.edge = () => `<aside class="sheet edge" role="dialog" aria-label="Edge">
 <i class="grip"></i>${iconButton('close', 'close', 'Close', { size: 26, className: 'dismissEdge' })}
 <h2>${icon('edgeStar', 16)} Edge</h2>
 <div class="benefitStage"></div>
 <div class="offer">
 <div class="plans">${edgePlans.map(planButton).join('')}</div>
 ${actionButton('checkout', 'Continue')}<small>Demo only. Review your plan before confirming.<br>No payment or automatic renewal.</small></div>
 </aside>`;
function playEdge() {
  const stage = findElement('.benefitStage');
  if (!stage) return;
  const first = modal.mode === 'reconnect' ? 'reconnect' : 'discover';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const copy =
    'Two tickets. Back row. You promised to watch at least twenty minutes of the movie. Better pick a short one.';
  const paint = (kind) => {
    if (!stage.isConnected) return;
    stage.innerHTML = edgeScene(kind);
    const node = findElement('#edgeRecap');
    if (!node) return;
    if (reduce) {
      node.textContent = copy;
      return;
    }
    const start = performance.now() + 850;
    function type(now) {
      if (!node.isConnected) return;
      const n = Math.max(0, Math.floor((now - start) / 15));
      node.textContent = copy.slice(0, n);
      if (n < copy.length) requestAnimationFrame(type);
    }
    requestAnimationFrame(type);
  };
  paint(first);
  if (!reduce)
    setTimeout(() => {
      if (!stage.isConnected) return;
      stage.classList.add('fading');
      setTimeout(() => {
        if (stage.isConnected) {
          paint(first === 'reconnect' ? 'discover' : 'reconnect');
          stage.classList.remove('fading');
        }
      }, 480);
    }, 5000);
}

// A second sheet separates plan selection from a purely local entitlement.
dialogs.checkout = () => {
  const plan = edgePlans[modal.plan];
  return `<aside class="sheet subscriptionSheet" role="dialog" aria-label="Confirm subscription">
  <i class="grip"></i><header><strong>Confirm Subscription</strong>${iconButton('cancelCheckout', 'close', 'Cancel', { size: 17 })}</header>
  <div class="subscriptionProduct"><img src="media/mask.svg" alt=""><div><b>Grindr Edge</b><small>${plan.term} · ${plan.price}</small></div></div>
  <p>Simulated subscription</p><p>Try Edge on this device. No payment, Apple ID, or renewal.</p>
  ${actionButton('confirmCheckout', 'Simulate subscription')}${button('cancelCheckout', 'Cancel', { className: 'cancelPurchase' })}</aside>`;
};
Object.assign(actions, {
  checkout: () => show('checkout', { plan: modal.plan, mode: modal.mode, filter: modal.filter }),
  cancelCheckout: () => show('edge', { plan: modal.plan, mode: modal.mode, filter: modal.filter }),
  confirmCheckout: () => {
    if (modal?.kind !== 'checkout') return;
    settings().edge = true;
    settings().previewPlan = modal.plan;
    if (modal.filter) (route.filters ??= {})[modal.filter] = true;
    commit();
    toast('Edge preview active · no charge');
  },
});

Object.assign(actions, {
  edge: ([mode]) => show('edge', { mode, plan: 0 }),
  plan: ([i]) => {
    modal.plan = +i;
    document.querySelectorAll('.plans button').forEach((n, j) => {
      n.classList.toggle('chosen', j === modal.plan);
      n.setAttribute('aria-pressed', String(j === modal.plan));
    });
  },
});
