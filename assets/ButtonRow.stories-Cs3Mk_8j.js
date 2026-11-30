import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{At as t,Bt as n,Ct as r,Dn as i,I as a,It as o,Jt as s,Mt as c,Nt as l,On as u,Ot as d,Sn as f,_n as p,_t as m,c as h,cn as g,gn as _,kt as v,x as y,yt as b}from"./iframe-Cj1LPre7.js";import{a as x,i as S,n as C,r as w,t as T}from"./create-runtime-stories-CsZkBofM.js";import{t as E}from"./Button-DwNs1HXe.js";import{O as D,t as O}from"./dist-DUzdoKau.js";function k(e,t){p(t,!1),y();var n=I(),a=l(n);M(a,{name:`One Button`,args:{initialFocus:`none`},template:e=>{var t=P(),n=c(t);D(n,{children:(e,t)=>{E(e,{type:`primary`,children:(e,t)=>{i();var n=r(`Save`);m(e,n)},$$slots:{default:!0}})},$$slots:{default:!0}}),u(t),m(e,t)},$$slots:{template:!0},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4">
  <ButtonRow>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var s=o(a,2);M(s,{name:`Two Buttons`,args:{initialFocus:`none`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var d=o(s,2);M(d,{name:`Three Buttons`,args:{initialFocus:`none`},template:e=>{var t=P(),n=c(t);D(n,{children:(e,t)=>{var n=F(),a=l(n);E(a,{type:`link`,children:(e,t)=>{i();var n=r(`Back`);m(e,n)},$$slots:{default:!0}});var s=o(a,2);E(s,{type:`secondary`,children:(e,t)=>{i();var n=r(`Cancel`);m(e,n)},$$slots:{default:!0}});var c=o(s,2);E(c,{type:`primary`,children:(e,t)=>{i();var n=r(`Save`);m(e,n)},$$slots:{default:!0}}),m(e,n)},$$slots:{default:!0}}),u(t),m(e,t)},$$slots:{template:!0},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4">
  <ButtonRow>
    <Button type="link">Back</Button>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var f=o(d,2);M(f,{name:`RTL`,args:{initialFocus:`none`,dir:`rtl`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var h=o(f,2);M(h,{name:`Initial Focus Primary`,args:{initialFocus:`last`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var g=o(h,2);M(g,{name:`Initial Focus Cancel`,args:{initialFocus:`first`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}}),m(e,n),_()}var A,j,M,N,P,F,I,L,R,z,B,V,H,U,W;function G(){return(G=e((()=>{t(),v(),x(),d(),O(),S(),h(),C(),A=(e,t)=>{let d=g(()=>f((t?.()).initialFocus,`none`)),p=g(()=>f((t?.()).dir,`ltr`));var h=P(),_=c(h);D(_,{get initialFocus(){return n(d)},children:(e,t)=>{var n=N(),a=l(n);E(a,{type:`secondary`,children:(e,t)=>{i();var n=r(`Cancel`);m(e,n)},$$slots:{default:!0}});var s=o(a,2);E(s,{type:`primary`,children:(e,t)=>{i();var n=r(`Save`);m(e,n)},$$slots:{default:!0}}),m(e,n)},$$slots:{default:!0}}),u(h),s(()=>{a(h,`dir`,n(p)),h.dir=h.dir}),m(e,h)},j={component:D,render:A,title:`Button/ButtonRow`,tags:[`autodocs`],argTypes:{initialFocus:{control:`select`,defaultValue:`none`,options:[`none`,`first`,`last`],description:`The enabled action that receives focus when the row mounts.`}}},{Story:M}=w(j),N=b(`<!> <!>`,1),P=b(`<div class="bg-(--pd-content-card-bg) p-4"><!></div>`),F=b(`<!> <!> <!>`,1),I=b(`<!> <!> <!> <!> <!> <!>`,1),k.__docgen={data:[],name:`ButtonRow.stories.svelte`},L=T(k,j),R=[`OneButton`,`TwoButtons`,`ThreeButtons`,`RTL`,`InitialFocusPrimary`,`InitialFocusCancel`],z={...L.OneButton,tags:[`svelte-csf-v5`]},B={...L.TwoButtons,tags:[`svelte-csf-v5`]},V={...L.ThreeButtons,tags:[`svelte-csf-v5`]},H={...L.RTL,tags:[`svelte-csf-v5`]},U={...L.InitialFocusPrimary,tags:[`svelte-csf-v5`]},W={...L.InitialFocusCancel,tags:[`svelte-csf-v5`]}})))()}G();export{W as InitialFocusCancel,U as InitialFocusPrimary,z as OneButton,H as RTL,V as ThreeButtons,B as TwoButtons,R as __namedExportsOrder,j as default};