const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1920,height:1080}});
 await p.goto('file:///home/user/vid/cards.html'); await p.evaluate(()=>document.fonts.ready);
 const shots=[
  ['hook_1','hook',{hide:['h2','h3','h4','h5']}],['hook_2','hook',{hide:['h3','h4','h5']}],['hook_3','hook',{hide:['h4','h5']}],['hook_4','hook',{hide:['h5']}],['hook_5','hook',{}],
  ['trust','trust',{}],
  ['ex_seal','explorer',{img:'ex_seal.jpg',chip:'Delivery tx: the seal, on-chain',hl:[492,655,1352,712]}],
  ['ex_cheat','explorer',{img:'ex_cheat.jpg',chip:'Seller tries accept(): reverted',hl:[20,165,450,205]}],
  ['ex_dispute','explorer',{img:'ex_dispute.jpg',chip:'Dispute tx: the proof is public',hl:[492,632,1352,712]}],
  ['ex_vote','explorer',{img:'ex_vote.jpg',chip:'Deciding vote: refund, jurors paid',hl:[476,280,1360,305]}],
  ['whatif_1','whatif',{hide:['w2','w3','w4']}],['whatif_2','whatif',{hide:['w3','w4']}],['whatif_3','whatif',{hide:['w4']}],['whatif_4','whatif',{}],
  ['avax','avax',{}],['close','close',{}]];
 for(const [n,id,o] of shots){ await p.reload(); await p.evaluate(()=>document.fonts.ready); await p.evaluate(([id,o])=>show(id,o),[id,o]); await p.waitForTimeout(150); await p.screenshot({path:`cards/${n}.png`}); }
 await b.close();})();
