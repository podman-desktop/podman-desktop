import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{At as t,Bt as n,Ct as r,It as i,Mt as a,Nt as o,On as s,Ot as c,Sn as l,Tn as u,_n as d,_t as f,c as p,kn as m,kt as h,ln as g,m as _,vn as v,x as y,yt as b}from"./iframe-DTXTjaVw.js";import{a as x,i as S,n as C,r as w,t as T}from"./create-runtime-stories-BuUM136U.js";import{P as E,W as D}from"./Icon-ktkjfa71.js";import{t as O,w as k}from"./dist-myqOfyx1.js";function A(e,t){v(t,!1),y();var a=z(),c=o(a);F(c,{name:`Basic`,args:{value:`Initial value`},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}});var l=i(c,2);F(l,{name:`Disabled`,args:{value:`Disabled dropdown`,disabled:!0},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}});var u=i(l,2);{let e=g(()=>({truncate:!0,class:`w-48 grow-0`,value:`ai`,options:[{value:`ai`,label:`Artificial intelligence and machine learning`,icon:E},{value:`containers`,label:`Container development and Kubernetes orchestration`},{value:`other`,label:`Other`}]}));F(u,{name:`Truncated labels`,get args(){return n(e)},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}})}var p=i(u,2);F(p,{name:`Left snippet`,children:(e,t)=>{k(e,{left:e=>{s();var t=r(`Selected value:\xA0`);f(e,t)},children:(e,t)=>{var n=R(),r=o(n);r.value=r.__value=`a`;var a=i(r,2);a.value=a.__value=`b`,f(e,n)},$$slots:{left:!0,default:!0}})},$$slots:{default:!0},parameters:{__svelteCsf:{rawCode:`<Dropdown {...args}>
  <Dropdown>
<option value="a">One</option>
<option value="b">Two</option>
{#snippet left()}
  Selected value:&nbsp;
{/snippet}
</Dropdown>
</Dropdown>`}}}),f(e,a),d()}var j,M,N,P,F,I,L,R,z,B,V,H,U,W,G;function K(){return(K=e((()=>{t(),h(),x(),c(),D(),O(),S(),p(),C(),{fn:j}=__STORYBOOK_MODULE_TEST__,M=(e,t,n=u)=>{let r=()=>l(t?.(),[`_children`]);var s=L(),c=a(s);k(c,_(r,{children:(e,t)=>{var n=I(),r=o(n);r.value=r.__value=`a`;var a=i(r,2);a.value=a.__value=`b`;var s=i(a,2);s.value=s.__value=`c`,f(e,n)},$$slots:{default:!0}})),m(s),f(e,s)},N=j().mockName(`onchange`),P={component:k,render:M,title:`Dropdown`,tags:[`autodocs`],argTypes:{value:{control:`text`,description:`Initial value shown in the dropdown`,defaultValue:``},onchange:N,disabled:{control:`boolean`,description:`Set the dropdown as being disabled`,defaultValue:!1},options:{description:`Dropdown items`}},parameters:{docs:{description:{component:"These are the stories for the `Dropdown` component."}}}},{Story:F}=w(P),I=b(`<option>Item A</option> <option>Item B</option> <option>Item C</option>`,1),L=b(`<div class="pb-24 flex flex-row"><!></div>`),R=b(`<option>One</option> <option>Two</option>`,1),z=b(`<!> <!> <!> <!>`,1),A.__docgen={data:[],name:`Dropdown.stories.svelte`},B=T(A,P),V=[`Basic`,`Disabled`,`TruncatedLabels`,`LeftSnippet`],H={...B.Basic,tags:[`svelte-csf-v5`]},U={...B.Disabled,tags:[`svelte-csf-v5`]},W={...B.TruncatedLabels,tags:[`svelte-csf-v5`]},G={...B.LeftSnippet,tags:[`svelte-csf-v5`]}})))()}K();export{H as Basic,U as Disabled,G as LeftSnippet,W as TruncatedLabels,V as __namedExportsOrder,P as default};