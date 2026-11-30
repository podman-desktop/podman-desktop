import{n as e}from"./rolldown-runtime-sJBDdmOt.js";import{$ as t,At as n,Bt as r,It as i,Mt as a,Nt as o,On as s,Ot as c,_n as l,_t as u,c as d,cn as f,et as p,gn as m,kt as h,m as g,vt as _,wn as v,x as y,xn as b,yt as x}from"./iframe-Cj1LPre7.js";import{a as S,i as C,n as w,r as T,t as E}from"./create-runtime-stories-CsZkBofM.js";import{C as D,L as O,P as k,U as A,a as j,b as M,c as N,l as P,w as F,z as I}from"./Icon-y9rdkDOi.js";import{S as L,t as R}from"./dist-DUzdoKau.js";function z(e,t){l(t,!1),y();var n=q(),a=o(n);{let e=f(()=>({items:[{title:`Item 1`,icon:P},{title:`Item 2`,icon:k},{title:`Item 3`,icon:I}]}));U(a,{name:`Basic`,get args(){return r(e)},parameters:{__svelteCsf:{rawCode:`<div class="flex min-h-52 justify-center p-10">
  <DropdownMenu>
    {#each args.items as item, index (index)}
      <DropdownMenu.Item {...item} />
    {/each}
  </DropdownMenu>
</div>`}}})}var s=i(a,2);U(s,{name:`Group with label`,get template(){return V},args:{label:`Open Browser`,urls:[`http://localhost:8080`,`http://localhost:9090`,`http://localhost:9443`]},parameters:{docs:{description:{story:`Items grouped under a label, between separators (e.g. the exposed ports of a container)`}},__svelteCsf:{rawCode:`<div class="flex min-h-[28rem] justify-center p-10">
  <DropdownMenu>
    <DropdownMenu.Item title="Open Logs" icon={faAlignLeft} />
    <DropdownMenu.Item title="Generate Kube" icon={faFileCode} />
    <DropdownMenu.Item title="Deploy to Kubernetes" icon={faRocket} />
    <DropdownMenu.Separator />
    <DropdownMenu.Group label={args.label}>
      {#each args.urls as url (url)}
        <DropdownMenu.Item title={url} icon={faExternalLinkSquareAlt} />
      {/each}
    </DropdownMenu.Group>
    <DropdownMenu.Separator />
    <DropdownMenu.Item title="Open Terminal" icon={faTerminal} />
    <DropdownMenu.Item title="Restart Container" icon={faArrowsRotate} />
    <DropdownMenu.Item title="Export Container" icon={faDownload} />
  </DropdownMenu>
</div>`}}}),u(e,n),m()}var B,V,H,U,W,G,K,q,J,Y,X,Z;function Q(){return(Q=e((()=>{n(),h(),S(),c(),A(),R(),C(),d(),w(),B=(e,n,i=v)=>{let c=()=>b(n?.(),[`_children`]);var l=W(),d=a(l);L(d,{children:(e,n)=>{var i=_(),a=o(i);t(a,1,()=>c().items,p,(e,t)=>{L.Item(e,g(()=>r(t)))}),u(e,i)},$$slots:{default:!0}}),s(l),u(e,l)},V=(e,n,c=v)=>{let l=()=>b(n?.(),[`_children`]);var d=K(),f=a(d);L(f,{children:(e,n)=>{var a=G(),s=o(a);L.Item(s,{title:`Open Logs`,get icon(){return j}});var c=i(s,2);L.Item(c,{title:`Generate Kube`,get icon(){return F}});var d=i(c,2);L.Item(d,{title:`Deploy to Kubernetes`,get icon(){return k}});var f=i(d,2);L.Separator(f,{});var p=i(f,2);L.Group(p,{get label(){return l().label},children:(e,n)=>{var i=_(),a=o(i);t(a,1,()=>l().urls,e=>e,(e,t)=>{L.Item(e,{get title(){return r(t)},get icon(){return D}})}),u(e,i)},$$slots:{default:!0}});var m=i(p,2);L.Separator(m,{});var h=i(m,2);L.Item(h,{title:`Open Terminal`,get icon(){return O}});var g=i(h,2);L.Item(g,{title:`Restart Container`,get icon(){return N}});var v=i(g,2);L.Item(v,{title:`Export Container`,get icon(){return M}}),u(e,a)},$$slots:{default:!0}}),s(d),u(e,d)},H={component:L,render:B,title:`DropdownMenu`,tags:[`autodocs`],args:{},parameters:{docs:{description:{component:"These are the stories for the `DropdownMenu` component.\nInteract with a drop down from a kebab menu."}}}},{Story:U}=T(H),W=x(`<div class="flex min-h-52 justify-center p-10"><!></div>`),G=x(`<!> <!> <!> <!> <!> <!> <!> <!> <!>`,1),K=x(`<div class="flex min-h-[28rem] justify-center p-10"><!></div>`),q=x(`<!> <!>`,1),z.__docgen={data:[],name:`DropdownMenu.stories.svelte`},J=E(z,H),Y=[`Basic`,`GroupWithLabel`],X={...J.Basic,tags:[`svelte-csf-v5`]},Z={...J.GroupWithLabel,tags:[`svelte-csf-v5`]}})))()}Q();export{X as Basic,Z as GroupWithLabel,Y as __namedExportsOrder,H as default};