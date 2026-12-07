import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{$ as t,At as n,Bt as r,It as i,Mt as a,Nt as o,Ot as s,Sn as c,Tn as l,_n as u,_t as d,c as f,et as p,kn as m,kt as h,ln as g,m as _,vn as v,vt as y,x as b,yt as x}from"./iframe-DTXTjaVw.js";import{a as S,i as C,n as w,r as T,t as E}from"./create-runtime-stories-BuUM136U.js";import{B as D,C as O,F as k,R as A,W as j,a as M,b as N,c as P,l as F,w as I}from"./Icon-ktkjfa71.js";import{S as L,t as R}from"./dist-myqOfyx1.js";function z(e,t){v(t,!1),b();var n=q(),a=o(n);{let e=g(()=>({items:[{title:`Item 1`,icon:F},{title:`Item 2`,icon:k},{title:`Item 3`,icon:D}]}));U(a,{name:`Basic`,get args(){return r(e)},parameters:{__svelteCsf:{rawCode:`<div class="flex min-h-52 justify-center p-10">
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
</div>`}}}),d(e,n),u()}var B,V,H,U,W,G,K,q,J,Y,X,Z;function Q(){return(Q=e((()=>{n(),h(),S(),s(),j(),R(),C(),f(),w(),B=(e,n,i=l)=>{let s=()=>c(n?.(),[`_children`]);var u=W(),f=a(u);L(f,{children:(e,n)=>{var i=y(),a=o(i);t(a,1,()=>s().items,p,(e,t)=>{L.Item(e,_(()=>r(t)))}),d(e,i)},$$slots:{default:!0}}),m(u),d(e,u)},V=(e,n,s=l)=>{let u=()=>c(n?.(),[`_children`]);var f=K(),p=a(f);L(p,{children:(e,n)=>{var a=G(),s=o(a);L.Item(s,{title:`Open Logs`,get icon(){return M}});var c=i(s,2);L.Item(c,{title:`Generate Kube`,get icon(){return I}});var l=i(c,2);L.Item(l,{title:`Deploy to Kubernetes`,get icon(){return k}});var f=i(l,2);L.Separator(f,{});var p=i(f,2);L.Group(p,{get label(){return u().label},children:(e,n)=>{var i=y(),a=o(i);t(a,1,()=>u().urls,e=>e,(e,t)=>{L.Item(e,{get title(){return r(t)},get icon(){return O}})}),d(e,i)},$$slots:{default:!0}});var m=i(p,2);L.Separator(m,{});var h=i(m,2);L.Item(h,{title:`Open Terminal`,get icon(){return A}});var g=i(h,2);L.Item(g,{title:`Restart Container`,get icon(){return P}});var _=i(g,2);L.Item(_,{title:`Export Container`,get icon(){return N}}),d(e,a)},$$slots:{default:!0}}),m(f),d(e,f)},H={component:L,render:B,title:`DropdownMenu`,tags:[`autodocs`],args:{},parameters:{docs:{description:{component:"These are the stories for the `DropdownMenu` component.\nInteract with a drop down from a kebab menu."}}}},{Story:U}=T(H),W=x(`<div class="flex min-h-52 justify-center p-10"><!></div>`),G=x(`<!> <!> <!> <!> <!> <!> <!> <!> <!>`,1),K=x(`<div class="flex min-h-[28rem] justify-center p-10"><!></div>`),q=x(`<!> <!>`,1),z.__docgen={data:[],name:`DropdownMenu.stories.svelte`},J=E(z,H),Y=[`Basic`,`GroupWithLabel`],X={...J.Basic,tags:[`svelte-csf-v5`]},Z={...J.GroupWithLabel,tags:[`svelte-csf-v5`]}})))()}Q();export{X as Basic,Z as GroupWithLabel,Y as __namedExportsOrder,H as default};