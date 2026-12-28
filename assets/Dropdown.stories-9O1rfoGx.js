import{n}from"./rolldown-runtime-Dxh6kD9_.js";import{At as T,Bt as e,Ct as k,It as S,Mt as y,Nt as o,On as s,Ot as p,Sn as l,Tn as u,_n as d,_t as f,c,kn as _,kt as h,ln as g,m,vn as v,x,yt as b}from"./iframe-3WU_9kKE.js";import{a,i,n as C,r,t}from"./create-runtime-stories-CWVk7LUw.js";import{P,W}from"./Icon-DxdiT50P.js";import{t as O,w}from"./dist-BdDMOhRC.js";function A(n,T){v(T,!1),x();var y=z(),p=o(y);F(p,{name:`Basic`,args:{value:`Initial value`},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}});var l=S(p,2);F(l,{name:`Disabled`,args:{value:`Disabled dropdown`,disabled:!0},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}});var u=S(l,2);{let n=g(()=>({truncate:!0,class:`w-48 grow-0`,value:`ai`,options:[{value:`ai`,label:`Artificial intelligence and machine learning`,icon:P},{value:`containers`,label:`Container development and Kubernetes orchestration`},{value:`other`,label:`Other`}]}));F(u,{name:`Truncated labels`,get args(){return e(n)},parameters:{__svelteCsf:{rawCode:`<div class="pb-24 flex flex-row">
  <Dropdown {...args}>
    <option value="a">Item A</option>
    <option value="b">Item B</option>
    <option value="c">Item C</option>
  </Dropdown>
</div>`}}})}var c=S(u,2);F(c,{name:`Left snippet`,children:(n,T)=>{w(n,{left:n=>{s();var T=k(`Selected value:\xA0`);f(n,T)},children:(n,T)=>{var e=R(),k=o(e);k.value=k.__value=`a`;var y=S(k,2);y.value=y.__value=`b`,f(n,e)},$$slots:{left:!0,default:!0}})},$$slots:{default:!0},parameters:{__svelteCsf:{rawCode:`<Dropdown {...args}>
  <Dropdown>
<option value="a">One</option>
<option value="b">Two</option>
{#snippet left()}
  Selected value:&nbsp;
{/snippet}
</Dropdown>
</Dropdown>`}}}),f(n,y),d()}var j,M,N,E,F,I,L,R,z,B,V,H,U,D,G;function K(){return(K=n((()=>{T(),h(),a(),p(),W(),O(),i(),c(),C(),{fn:j}=__STORYBOOK_MODULE_TEST__,M=(n,T,e=u)=>{let k=()=>l(T?.(),[`_children`]);var s=L(),p=y(s);w(p,m(k,{children:(n,T)=>{var e=I(),k=o(e);k.value=k.__value=`a`;var y=S(k,2);y.value=y.__value=`b`;var s=S(y,2);s.value=s.__value=`c`,f(n,e)},$$slots:{default:!0}})),_(s),f(n,s)},N=j().mockName(`onchange`),E={component:w,render:M,title:`Dropdown`,tags:[`autodocs`],argTypes:{value:{control:`text`,description:`Initial value shown in the dropdown`,defaultValue:``},onchange:N,disabled:{control:`boolean`,description:`Set the dropdown as being disabled`,defaultValue:!1},options:{description:`Dropdown items`}},parameters:{docs:{description:{component:"These are the stories for the `Dropdown` component."}}}},{Story:F}=r(E),I=b(`<option>Item A</option> <option>Item B</option> <option>Item C</option>`,1),L=b(`<div class="pb-24 flex flex-row"><!></div>`),R=b(`<option>One</option> <option>Two</option>`,1),z=b(`<!> <!> <!> <!>`,1),A.__docgen={data:[],name:`Dropdown.stories.svelte`},B=t(A,E),V=[`Basic`,`Disabled`,`TruncatedLabels`,`LeftSnippet`],H={...B.Basic,tags:[`svelte-csf-v5`]},U={...B.Disabled,tags:[`svelte-csf-v5`]},D={...B.TruncatedLabels,tags:[`svelte-csf-v5`]},G={...B.LeftSnippet,tags:[`svelte-csf-v5`]}})))()}K();export{H as Basic,U as Disabled,G as LeftSnippet,D as TruncatedLabels,V as __namedExportsOrder,E as default};