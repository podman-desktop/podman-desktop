import{n}from"./rolldown-runtime-Dxh6kD9_.js";import{$ as E,At as e,Bt as T,It as O,Mt as L,Nt as o,Ot as s,Sn as f,Tn as k,_n as u,_t as d,c,et as p,kn as _,kt as h,ln as g,m,vn as v,vt as y,x,yt as N}from"./iframe-TsPjSnVa.js";import{a,i,n as I,r,t}from"./create-runtime-stories-DbiFRLah.js";import{B,C,F,R,W,a as M,b,c as P,l,w}from"./Icon-D3Nu4zXp.js";import{S,t as A}from"./dist-DClmj87n.js";function z(n,E){v(E,!1),x();var e=q(),L=o(e);{let n=g(()=>({items:[{title:`Item 1`,icon:l},{title:`Item 2`,icon:F},{title:`Item 3`,icon:B}]}));U(L,{name:`Basic`,get args(){return T(n)},parameters:{__svelteCsf:{rawCode:`<div class="flex min-h-52 justify-center p-10">
  <DropdownMenu>
    {#each args.items as item, index (index)}
      <DropdownMenu.Item {...item} />
    {/each}
  </DropdownMenu>
</div>`}}})}var s=O(L,2);U(s,{name:`Group with label`,get template(){return V},args:{label:`Open Browser`,urls:[`http://localhost:8080`,`http://localhost:9090`,`http://localhost:9443`]},parameters:{docs:{description:{story:`Items grouped under a label, between separators (e.g. the exposed ports of a container)`}},__svelteCsf:{rawCode:`<div class="flex min-h-[28rem] justify-center p-10">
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
</div>`}}}),d(n,e),u()}var D,V,H,U,j,G,K,q,J,Y,X,Z;function Q(){return(Q=n((()=>{e(),h(),a(),s(),W(),A(),i(),c(),I(),D=(n,e,O=k)=>{var s=j(),u=L(s);S(u,{children:(n,O)=>{var L=y(),s=o(L);E(s,1,()=>f(e?.(),[`_children`]).items,p,(n,E)=>{S.Item(n,m(()=>T(E)))}),d(n,L)},$$slots:{default:!0}}),_(s),d(n,s)},V=(n,e,s=k)=>{let u=()=>f(e?.(),[`_children`]);var c=K(),p=L(c);S(p,{children:(n,e)=>{var L=G(),s=o(L);S.Item(s,{title:`Open Logs`,get icon(){return M}});var f=O(s,2);S.Item(f,{title:`Generate Kube`,get icon(){return w}});var k=O(f,2);S.Item(k,{title:`Deploy to Kubernetes`,get icon(){return F}});var c=O(k,2);S.Separator(c,{});var p=O(c,2);S.Group(p,{get label(){return u().label},children:(n,e)=>{var O=y(),L=o(O);E(L,1,()=>u().urls,n=>n,(n,E)=>{S.Item(n,{get title(){return T(E)},get icon(){return C}})}),d(n,O)},$$slots:{default:!0}});var _=O(p,2);S.Separator(_,{});var h=O(_,2);S.Item(h,{title:`Open Terminal`,get icon(){return R}});var g=O(h,2);S.Item(g,{title:`Restart Container`,get icon(){return P}});var m=O(g,2);S.Item(m,{title:`Export Container`,get icon(){return b}}),d(n,L)},$$slots:{default:!0}}),_(c),d(n,c)},H={component:S,render:D,title:`DropdownMenu`,tags:[`autodocs`],args:{},parameters:{docs:{description:{component:"These are the stories for the `DropdownMenu` component.\nInteract with a drop down from a kebab menu."}}}},{Story:U}=r(H),j=N(`<div class="flex min-h-52 justify-center p-10"><!></div>`),G=N(`<!> <!> <!> <!> <!> <!> <!> <!> <!>`,1),K=N(`<div class="flex min-h-[28rem] justify-center p-10"><!></div>`),q=N(`<!> <!>`,1),z.__docgen={data:[],name:`DropdownMenu.stories.svelte`},J=t(z,H),Y=[`Basic`,`GroupWithLabel`],X={...J.Basic,tags:[`svelte-csf-v5`]},Z={...J.GroupWithLabel,tags:[`svelte-csf-v5`]}})))()}Q();export{X as Basic,Z as GroupWithLabel,Y as __namedExportsOrder,H as default};