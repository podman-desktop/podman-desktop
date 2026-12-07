import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{At as t,Bt as n,Cn as r,Ct as i,I as a,It as o,Mt as s,Nt as c,On as l,Ot as u,Yt as d,_n as f,_t as p,c as m,kn as h,kt as g,ln as _,vn as v,x as y,yt as b}from"./iframe-DTXTjaVw.js";import{a as x,i as S,n as C,r as w,t as T}from"./create-runtime-stories-BuUM136U.js";import{t as E}from"./Button-VKlEAqxV.js";import{O as D,t as O}from"./dist-myqOfyx1.js";function k(e,t){v(t,!1),y();var n=I(),r=c(n);M(r,{name:`One Button`,args:{initialFocus:`none`},template:e=>{var t=P(),n=s(t);D(n,{children:(e,t)=>{E(e,{type:`primary`,children:(e,t)=>{l();var n=i(`Save`);p(e,n)},$$slots:{default:!0}})},$$slots:{default:!0}}),h(t),p(e,t)},$$slots:{template:!0},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4">
  <ButtonRow>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var a=o(r,2);M(a,{name:`Two Buttons`,args:{initialFocus:`none`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var u=o(a,2);M(u,{name:`Three Buttons`,args:{initialFocus:`none`},template:e=>{var t=P(),n=s(t);D(n,{children:(e,t)=>{var n=F(),r=c(n);E(r,{type:`link`,children:(e,t)=>{l();var n=i(`Back`);p(e,n)},$$slots:{default:!0}});var a=o(r,2);E(a,{type:`secondary`,children:(e,t)=>{l();var n=i(`Cancel`);p(e,n)},$$slots:{default:!0}});var s=o(a,2);E(s,{type:`primary`,children:(e,t)=>{l();var n=i(`Save`);p(e,n)},$$slots:{default:!0}}),p(e,n)},$$slots:{default:!0}}),h(t),p(e,t)},$$slots:{template:!0},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4">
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
</div>`}}});var m=o(d,2);M(m,{name:`Initial Focus Primary`,args:{initialFocus:`last`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}});var g=o(m,2);M(g,{name:`Initial Focus Cancel`,args:{initialFocus:`first`},parameters:{__svelteCsf:{rawCode:`<div class="bg-(--pd-content-card-bg) p-4" {dir}>
  <ButtonRow {initialFocus}>
    <Button type="secondary">Cancel</Button>
    <Button type="primary">Save</Button>
  </ButtonRow>
</div>`}}}),p(e,n),f()}var A,j,M,N,P,F,I,L,R,z,B,V,H,U,W;function G(){return(G=e((()=>{t(),g(),x(),u(),O(),S(),m(),C(),A=(e,t)=>{let u=_(()=>r((t?.()).initialFocus,`none`)),f=_(()=>r((t?.()).dir,`ltr`));var m=P(),g=s(m);D(g,{get initialFocus(){return n(u)},children:(e,t)=>{var n=N(),r=c(n);E(r,{type:`secondary`,children:(e,t)=>{l();var n=i(`Cancel`);p(e,n)},$$slots:{default:!0}});var a=o(r,2);E(a,{type:`primary`,children:(e,t)=>{l();var n=i(`Save`);p(e,n)},$$slots:{default:!0}}),p(e,n)},$$slots:{default:!0}}),h(m),d(()=>{a(m,`dir`,n(f)),m.dir=m.dir}),p(e,m)},j={component:D,render:A,title:`Button/ButtonRow`,tags:[`autodocs`],argTypes:{initialFocus:{control:`select`,defaultValue:`none`,options:[`none`,`first`,`last`],description:`The enabled action that receives focus when the row mounts.`}}},{Story:M}=w(j),N=b(`<!> <!>`,1),P=b(`<div class="bg-(--pd-content-card-bg) p-4"><!></div>`),F=b(`<!> <!> <!>`,1),I=b(`<!> <!> <!> <!> <!> <!>`,1),k.__docgen={data:[],name:`ButtonRow.stories.svelte`},L=T(k,j),R=[`OneButton`,`TwoButtons`,`ThreeButtons`,`RTL`,`InitialFocusPrimary`,`InitialFocusCancel`],z={...L.OneButton,tags:[`svelte-csf-v5`]},B={...L.TwoButtons,tags:[`svelte-csf-v5`]},V={...L.ThreeButtons,tags:[`svelte-csf-v5`]},H={...L.RTL,tags:[`svelte-csf-v5`]},U={...L.InitialFocusPrimary,tags:[`svelte-csf-v5`]},W={...L.InitialFocusCancel,tags:[`svelte-csf-v5`]}})))()}G();export{W as InitialFocusCancel,U as InitialFocusPrimary,z as OneButton,H as RTL,V as ThreeButtons,B as TwoButtons,R as __namedExportsOrder,j as default};