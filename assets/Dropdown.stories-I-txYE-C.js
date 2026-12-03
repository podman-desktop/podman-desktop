import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{At as t,Bt as n,Ct as r,En as i,It as a,Mt as o,Nt as s,Ot as c,Sn as l,Tn as u,_t as d,c as f,hn as p,kt as m,m as h,mn as g,on as _,x as v,yn as y,yt as b}from"./iframe-CWp4TI6i.js";import{a as x,i as S,n as C,r as w,t as T}from"./create-runtime-stories-U8joR3_t.js";import{P as E,W as D}from"./Icon-BVR3Xouq.js";import{t as O,w as k}from"./dist-BgUvJKCj.js";function A(e,t){p(t,!1),v();var i=z(),o=s(i);F(o,{name:`Basic`,args:{value:`Initial value`},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}});var c=a(o,2);F(c,{name:`Disabled`,args:{value:`Disabled dropdown`,disabled:!0},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}});var l=a(c,2);{let e=_(()=>({truncate:!0,class:`w-48 grow-0`,value:`ai`,options:[{value:`ai`,label:`Artificial intelligence and machine learning`,icon:E},{value:`containers`,label:`Container development and Kubernetes orchestration`},{value:`other`,label:`Other`}]}));F(l,{name:`Truncated labels`,get args(){return n(e)},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}})}var f=a(l,2);F(f,{name:`Left snippet`,children:(e,t)=>{k(e,{left:e=>{u();var t=r(`Selected value:\xA0`);d(e,t)},children:(e,t)=>{var n=R(),r=s(n);r.value=r.__value=`a`;var i=a(r,2);i.value=i.__value=`b`,d(e,n)},$$slots:{left:!0,default:!0}})},$$slots:{default:!0},parameters:{__svelteCsf:{rawCode:`<Dropdown {...args}>
  <Dropdown>
<option value="a">One</option>
<option value="b">Two</option>
{#snippet left()}
  Selected value:&nbsp;
{/snippet}
</Dropdown>
</Dropdown>`}}}),d(e,i),g()}var j,M,N,P,F,I,L,R,z,B,V,H,U,W,G;function K(){return(K=e((()=>{t(),m(),x(),c(),D(),O(),S(),f(),C(),{fn:j}=__STORYBOOK_MODULE_TEST__,M=(e,t,n=l)=>{let r=()=>y(t?.(),[`_children`]);var c=L(),u=o(c);k(u,h(r,{children:(e,t)=>{var n=I(),r=s(n);r.value=r.__value=`a`;var i=a(r,2);i.value=i.__value=`b`;var o=a(i,2);o.value=o.__value=`c`,d(e,n)},$$slots:{default:!0}})),i(c),d(e,c)},N=j().mockName(`onchange`),P={component:k,render:M,title:`Dropdown`,tags:[`autodocs`],argTypes:{value:{control:`text`,description:`Initial value shown in the dropdown`,defaultValue:``},onchange:N,disabled:{control:`boolean`,description:`Set the dropdown as being disabled`,defaultValue:!1},options:{description:`Dropdown items`}},parameters:{docs:{description:{component:"These are the stories for the `Dropdown` component."}}}},{Story:F}=w(P),I=b(`<option>Item A</option> <option>Item B</option> <option>Item C</option>`,1),L=b(`<div class="pb-24 flex flex-row"><!></div>`),R=b(`<option>One</option> <option>Two</option>`,1),z=b(`<!> <!> <!> <!>`,1),A.__docgen={data:[],name:`Dropdown.stories.svelte`},B=T(A,P),V=[`Basic`,`Disabled`,`TruncatedLabels`,`LeftSnippet`],H={...B.Basic,tags:[`svelte-csf-v5`]},U={...B.Disabled,tags:[`svelte-csf-v5`]},W={...B.TruncatedLabels,tags:[`svelte-csf-v5`]},G={...B.LeftSnippet,tags:[`svelte-csf-v5`]}})))()}K();export{H as Basic,U as Disabled,G as LeftSnippet,W as TruncatedLabels,V as __namedExportsOrder,P as default};