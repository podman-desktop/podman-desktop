import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{At as T,Bt as n,Cn as w,Ct as S,I,It as o,Mt as s,Nt as m,On as l,Ot as u,Yt as d,_n as f,_t as p,c,kn as h,kt as g,ln as _,vn as v,x,yt as b}from"./iframe-3WU_9kKE.js";import{a,i,n as C,r,t}from"./create-runtime-stories-CWVk7LUw.js";import{t as E}from"./Button-14jTFZlY.js";import{O,t as D}from"./dist-BdDMOhRC.js";function k(e,T){v(T,!1),x();var n=y(),w=m(n);M(w,{name:`One Button`,args:{initialFocus:`none`},template:e=>{var T=P(),n=s(T);O(n,{children:(e,T)=>{E(e,{type:`primary`,children:(e,T)=>{l();var n=S(`Save`);p(e,n)},$$slots:{default:!0}})},$$slots:{default:!0}}),h(T),p(e,T)},$$slots:{template:!0},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4">
  <ButtonRow>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var I=o(w,2);M(I,{name:`Two Buttons`,args:{initialFocus:`none`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var u=o(I,2);M(u,{name:`Three Buttons`,args:{initialFocus:`none`},template:e=>{var T=P(),n=s(T);O(n,{children:(e,T)=>{var n=F(),w=m(n);E(w,{type:`link`,children:(e,T)=>{l();var n=S(`Back`);p(e,n)},$$slots:{default:!0}});var I=o(w,2);E(I,{type:`secondary`,children:(e,T)=>{l();var n=S(`Cancel`);p(e,n)},$$slots:{default:!0}});var s=o(I,2);E(s,{type:`primary`,children:(e,T)=>{l();var n=S(`Save`);p(e,n)},$$slots:{default:!0}}),p(e,n)},$$slots:{default:!0}}),h(T),p(e,T)},$$slots:{template:!0},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4">
  <ButtonRow>
    <Button type="link">Back</Button>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var d=o(u,2);M(d,{name:`RTL`,args:{initialFocus:`none`,dir:`rtl`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var c=o(d,2);M(c,{name:`Initial Focus Primary`,args:{initialFocus:`last`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var g=o(c,2);M(g,{name:`Initial Focus Cancel`,args:{initialFocus:`first`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}}),p(e,n),f()}var A,j,M,N,P,F,y,L,R,z,B,V,H,U,W;function G(){return(G=e((()=>{T(),g(),a(),u(),D(),i(),c(),C(),A=(e,T)=>{let u=_(()=>w((T?.()).initialFocus,`none`)),f=_(()=>w((T?.()).dir,`ltr`));var c=P(),g=s(c);O(g,{get initialFocus(){return n(u)},children:(e,T)=>{var n=N(),w=m(n);E(w,{type:`secondary`,children:(e,T)=>{l();var n=S(`Cancel`);p(e,n)},$$slots:{default:!0}});var I=o(w,2);E(I,{type:`primary`,children:(e,T)=>{l();var n=S(`Save`);p(e,n)},$$slots:{default:!0}}),p(e,n)},$$slots:{default:!0}}),h(c),d(()=>{I(c,`dir`,n(f)),c.dir=c.dir}),p(e,c)},j={component:O,render:A,title:`Button/ButtonRow`,tags:[`autodocs`],argTypes:{initialFocus:{control:`select`,defaultValue:`none`,options:[`none`,`first`,`last`],description:`The enabled action that receives focus when the row mounts.`}}},{Story:M}=r(j),N=b(`<!> <!>`,1),P=b(`<div class="bg-(--pd-content-card-bg) p-4"><!></div>`),F=b(`<!> <!> <!>`,1),y=b(`<!> <!> <!> <!> <!> <!>`,1),k.__docgen={data:[],name:`ButtonRow.stories.svelte`},L=t(k,j),R=[`OneButton`,`TwoButtons`,`ThreeButtons`,`RTL`,`InitialFocusPrimary`,`InitialFocusCancel`],z={...L.OneButton,tags:[`svelte-csf-v5`]},B={...L.TwoButtons,tags:[`svelte-csf-v5`]},V={...L.ThreeButtons,tags:[`svelte-csf-v5`]},H={...L.RTL,tags:[`svelte-csf-v5`]},U={...L.InitialFocusPrimary,tags:[`svelte-csf-v5`]},W={...L.InitialFocusCancel,tags:[`svelte-csf-v5`]}})))()}G();export{W as InitialFocusCancel,U as InitialFocusPrimary,z as OneButton,H as RTL,V as ThreeButtons,B as TwoButtons,R as __namedExportsOrder,j as default};