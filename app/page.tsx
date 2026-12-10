"use client";
import { useEffect, useMemo, useState } from "react";
import { buildCatalogue } from "@/lib/catalogue";
import type { Product } from "@/lib/catalogue";
import type { Offer, SourceResult } from "@/lib/types";
import ProductImage from "./ProductImage";

type Data = { offers: Offer[]; sources: SourceResult[]; checkedAt: string | null; refreshing?: boolean };
type Saved = { key: string; name: string; price: number; currency: string; merchant: string; url: string };
const categories = [
 {name:"Appliances",subs:["Fridges","Freezers","Televisions","Washing machines","Air conditioners","Cookers"]},
 {name:"Phones & tablets",subs:["Smartphones","Feature phones","Tablets","Phone accessories"]},
 {name:"Computers",subs:["Laptops","Desktops","Monitors","Computer accessories"]},
 {name:"Fashion",subs:["Men's clothing","Women's clothing","Shoes","Bags"]},
 {name:"Home & living",subs:["Furniture","Kitchenware","Bedding","Lighting"]},
 {name:"Groceries",subs:["Food","Drinks","Household supplies"]},
 {name:"Automotive",subs:["Car parts","Tyres","Automotive accessories"]},
 {name:"Beauty & health",subs:["Skincare","Haircare","Personal care"]}
];
const money = (n:number,currency:string) => {
 try { return new Intl.NumberFormat("en", {style:"currency",currency: /^[A-Z]{3}$/.test(currency) ? currency : "GHS", maximumFractionDigits:2}).format(n); }
 catch { return (currency || "") + " " + n.toFixed(2); }
};
// "Updated 5 min ago" style freshness label
const ago = (iso:string) => {
 const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
 if (Number.isNaN(mins)) return "recently";
 if (mins < 1) return "just now";
 if (mins < 60) return mins + " min ago";
 const hours = Math.round(mins / 60);
 return hours < 24 ? hours + " hr ago" : Math.round(hours / 24) + " days ago";
};
// Saved items live in the visitor's browser, so only keep well-formed entries with web links
const cleanSaved = (value:unknown):Saved[] => Array.isArray(value)
 ? value.filter((s):s is Saved => !!s && typeof s.key==="string" && typeof s.name==="string" && typeof s.price==="number"
   && typeof s.currency==="string" && typeof s.merchant==="string" && typeof s.url==="string" && /^https?:\/\//.test(s.url))
 : [];

export default function Home(){
 const [category,setCategory]=useState("Appliances");
 const [subcategory,setSubcategory]=useState("Fridges");
 const [query,setQuery]=useState("");
 const [brand,setBrand]=useState("");
 const [store,setStore]=useState("");
 const [sort,setSort]=useState("price");
 const [data,setData]=useState<Data|null>(null);
 const [failed,setFailed]=useState(false);
 const [open,setOpen]=useState("");
 const [picked,setPicked]=useState<string[]>([]);
 const [saved,setSaved]=useState<Saved[]>([]);
 const [ready,setReady]=useState(false);
 const [showSaved,setShowSaved]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [refreshing,setRefreshing]=useState(false);

 useEffect(()=>{
  try { const raw=localStorage.getItem("pf-saved"); if(raw) setSaved(cleanSaved(JSON.parse(raw))); } catch {}
  setReady(true);
 },[]);
 useEffect(()=>{
  if(!ready) return;
  try { localStorage.setItem("pf-saved",JSON.stringify(saved)); } catch {}
 },[saved,ready]);

 useEffect(()=>{
  if(!data?.refreshing) return;
  const timer=setTimeout(()=>setAttempt(n=>n+1),8000);
  return ()=>clearTimeout(timer);
 },[data?.refreshing,subcategory]);

 useEffect(()=>{
  const controller=new AbortController();
  const cacheKey="pf-cache:"+subcategory;
  let hasCached=false;
  try {
   const raw=sessionStorage.getItem(cacheKey);
   if(raw){const parsed=JSON.parse(raw) as Data;if(Array.isArray(parsed.offers)&&Array.isArray(parsed.sources)){setData(parsed);hasCached=true;}}
  } catch {}
  if(!hasCached)setData(null);
  setFailed(false);setRefreshing(true);setBrand("");setStore("");setOpen("");setPicked([]);
  fetch("/api/offers?subcategory="+encodeURIComponent(subcategory),{signal:controller.signal})
   .then(r=>{if(!r.ok)throw new Error();return r.json() as Promise<Data>;})
   .then(next=>{setData(next);try{sessionStorage.setItem(cacheKey,JSON.stringify(next));}catch{}})
   .catch(()=>{if(!controller.signal.aborted&&!hasCached)setFailed(true);})
   .finally(()=>{if(!controller.signal.aborted)setRefreshing(false);});
  return ()=>controller.abort();
 },[subcategory,attempt]);

 const catalogue=useMemo(()=>buildCatalogue(data?.offers||[]),[data]);
 const brands=[...new Set(catalogue.map(p=>p.brand))].sort();
 const stores=[...new Set((data?.offers||[]).map(o=>o.merchant))].sort();
 const shown=catalogue
  .filter(p=>(!brand||p.brand===brand)&&(!store||p.offers.some(o=>o.merchant===store)))
  .filter(p=>[p.brand,...p.offers.flatMap(o=>[o.name,o.merchant])].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
  .sort((a,b)=>sort==="discount"?(b.bestDiscount??0)-(a.bestDiscount??0):sort==="high"?b.lowest-a.lowest:a.lowest-b.lowest);
 // Biggest discounts right now: the single offer with the largest stated discount for each product
 const drops=catalogue
  .flatMap(p=>{const o=p.offers.reduce((a,b)=>(b.discount??0)>(a.discount??0)?b:a);return (o.discount??0)>0?[{p,o}]:[];})
  .sort((a,b)=>(b.o.discount??0)-(a.o.discount??0)).slice(0,3);
 const compared=picked.flatMap(key=>catalogue.find(p=>p.key===key)||[]);
 const toggle=(key:string)=>setPicked(list=>list.includes(key)?list.filter(k=>k!==key):list.length<3?[...list,key]:list);
 const isSaved=(key:string)=>saved.some(s=>s.key===key);
 const toggleSave=(p:Product)=>setSaved(list=>list.some(s=>s.key===p.key)?list.filter(s=>s.key!==p.key)
  :[...list,{key:p.key,name:p.name,price:p.lowest,currency:p.currency,merchant:p.offers[0].merchant,url:p.offers[0].url}]);
 const openSaved=()=>{setShowSaved(true);setTimeout(()=>document.getElementById("saved")?.scrollIntoView({behavior:"smooth"}),0);};
 const active=categories.find(c=>c.name===category)||categories[0];
 const loading=!data&&!failed;

 return <main id="top">
  <header className="top"><div className="wrap topinner"><a className="brand" href="#top">Promo<span>Finder</span></a><nav className="nav"><a href="#categories">Catalogue</a><button onClick={openSaved}>Saved{saved.length>0&&" ("+saved.length+")"}</button><a href="#how">How it works</a><span>Ghana</span></nav></div></header>
  <section className="hero"><div className="wrap"><div className="eyebrow">Compare promotions from different sellers</div><h1>Find discounts across<br/>stores in one place.</h1><p>Browse the catalogue, compare prices and versions, then buy from the original seller.</p><form className="heroSearch glass" onSubmit={e=>{e.preventDefault();document.getElementById("results")?.scrollIntoView({behavior:"smooth"});}}><input aria-label={"Search in "+subcategory} placeholder={"Search in "+subcategory.toLowerCase()+"…"} value={query} onChange={e=>setQuery(e.target.value)}/><button type="submit">Search</button></form><div className="trustline">We do not sell products. Purchases happen on the seller&apos;s platform.</div>{drops.slice(0,4).map(({p,o},i)=><a className={"orbitCard o"+(i+1)} key={p.key} href={o.url} target="_blank" rel="noreferrer"><span className="discount">{o.discount}% off</span><b>{p.name}</b><span className="dropPrice">{money(o.newPrice,o.currency)}</span></a>)}</div></section>
  <section className="wrap browse" id="categories">
   <div className="sectionhead"><h2>Catalogue</h2><span className="muted">Choose a category, then a product type</span></div>
   <div className="categoryGrid">{categories.map(c=><button key={c.name} onClick={()=>{setCategory(c.name);setSubcategory(c.subs[0]);}} className={category===c.name?"category active":"category"}><span>{c.name}</span></button>)}</div>
   <div className="chips subhead">{active.subs.map(s=><button key={s} onClick={()=>setSubcategory(s)} className={subcategory===s?"chip selected":"chip"}>{s}</button>)}</div>

   {showSaved&&<section className="savedPanel" id="saved"><div className="compareHead"><h3>Saved items {saved.length>0&&"("+saved.length+")"}</h3><button className="chip" onClick={()=>setShowSaved(false)}>Close</button></div>
    {saved.length===0?<p className="muted">Tap the heart on any product to keep it here. Saved items stay on this device.</p>
    :saved.map(s=><div className="sourceRow" key={s.key}><span>{s.name}<br/><small className="muted">{s.merchant} · {money(s.price,s.currency)} when saved</small></span><span><a href={s.url} target="_blank" rel="noreferrer">View ↗</a> <button className="linkBtn" onClick={()=>setSaved(list=>list.filter(x=>x.key!==s.key))}>Remove</button></span></div>)}
    {saved.length>0&&<p className="disclaimer">Prices may have changed since you saved them. Confirm with the seller.</p>}
   </section>}

   <div className="resultsHead" id="results"><h2>{subcategory}</h2><span className="count" aria-live="polite">{loading?"Collecting…":shown.length+" products"}</span></div>
   <div className="filters">
    <select aria-label="Brand" value={brand} onChange={e=>setBrand(e.target.value)}><option value="">All brands</option>{brands.map(b=><option key={b}>{b}</option>)}</select>
    <select aria-label="Store" value={store} onChange={e=>setStore(e.target.value)}><option value="">All stores</option>{stores.map(s=><option key={s}>{s}</option>)}</select>
    <select aria-label="Sort" value={sort} onChange={e=>setSort(e.target.value)}><option value="price">Lowest price</option><option value="high">Highest price</option><option value="discount">Biggest discount</option></select>
   </div>
   {data?.checkedAt&&<p className="sourceSummary"><span className="live"/>{data.refreshing||refreshing?"Refreshing catalogue in the background · ":"Updated "}{ago(data.checkedAt)} · {new Date(data.checkedAt).toLocaleString()}</p>}

   {drops.length>0&&<section className="drops"><h3>Biggest discounts in {subcategory.toLowerCase()}</h3><div className="dropGrid">{drops.map(({p,o})=><a className="drop" key={p.key} href={o.url} target="_blank" rel="noreferrer"><span className="discount">{o.discount}% off</span><b>{p.name}</b><span className="dropPrice">{money(o.newPrice,o.currency)}{o.oldPrice&&<del>{money(o.oldPrice,o.currency)}</del>}</span><small>{o.merchant} ↗</small></a>)}</div></section>}

   {compared.length>0&&<div className="compare"><div className="compareHead"><b>Comparing {compared.length} of 3</b><button className="chip" onClick={()=>setPicked([])}>Clear</button></div>
    <div className="tableScroll"><table><tbody>
     <tr><th>Product</th>{compared.map(p=><td key={p.key}><b>{p.name}</b></td>)}</tr>
     <tr><th>Brand</th>{compared.map(p=><td key={p.key}>{p.brand}</td>)}</tr>
     <tr><th>Size / capacity</th>{compared.map(p=><td key={p.key}>{p.specs.join(", ")||"Not stated"}</td>)}</tr>
     <tr><th>Lowest price</th>{compared.map(p=><td key={p.key}>{money(p.lowest,p.currency)}</td>)}</tr>
     <tr><th>Best discount</th>{compared.map(p=><td key={p.key}>{p.bestDiscount===null?"Not stated":p.bestDiscount+"%"}</td>)}</tr>
     <tr><th>Cheapest at</th>{compared.map(p=><td key={p.key}><a href={p.offers[0].url} target="_blank" rel="noreferrer">{p.offers[0].merchant} ↗</a></td>)}</tr>
    </tbody></table></div></div>}

   {loading?<><p className="muted" role="status">Checking public retailer pages…</p><div className="productGrid" aria-busy="true">{[0,1,2].map(i=><div className="product skeleton" key={i} aria-hidden="true"><div className="skelVisual"/><div className="skelLine"/><div className="skelLine short"/></div>)}</div></>
   :shown.length===0?<div className="empty"><h3>{failed?"Could not load promotions":data?.refreshing?"Preparing the catalogue":"No matching promotions"}</h3><p>{failed?"Please try again.":data?.refreshing?"The first snapshot is being collected. This page will check again automatically.":"We only show offers actually collected from retailer pages."}</p>{failed?<button className="chip primary" onClick={()=>setAttempt(n=>n+1)}>Try again</button>:(brand||store||query)&&<button className="chip primary" onClick={()=>{setBrand("");setStore("");setQuery("");}}>Clear filters</button>}</div>
   :<div className="productGrid">{shown.map(p=>{
     const versions=catalogue.filter(v=>v.key!==p.key&&p.brand!=="Unspecified"&&v.brand===p.brand);
     const isOpen=open===p.key;
     const best=p.offers[0];
     const save=best.oldPrice&&best.oldPrice>best.newPrice?best.oldPrice-best.newPrice:0;
     return <article className="product" key={p.key}>
      <div className="productVisual"><ProductImage src={p.image} alt={p.name}/>
       {p.stores>1&&<span className="tag">{p.stores} stores</span>}
       <button className="saveBtn" aria-pressed={isSaved(p.key)} aria-label={isSaved(p.key)?"Remove "+p.name+" from saved":"Save "+p.name} onClick={()=>toggleSave(p)}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 21s-7-4.4-9.3-9C1.2 8.6 3.3 5 6.8 5c2 0 3.5 1.1 5.2 3 1.7-1.9 3.2-3 5.2-3 3.5 0 5.6 3.6 4.1 7C19 16.6 12 21 12 21z" fill={isSaved(p.key)?"currentColor":"none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/></svg></button>
      </div>
      <div className="productBody">
       <div className="productMeta">{[p.brand,...p.specs].join(" · ")}</div><h3>{p.name}</h3>
       <div className="priceRow"><strong>{p.stores>1?"From ":""}{money(p.lowest,p.currency)}</strong>{best.oldPrice&&<del>{money(best.oldPrice,p.currency)}</del>}{best.discount!==null&&<span className="discount">{best.discount}% off</span>}</div>
       {save>0&&<div className="save">You save {money(save,p.currency)}</div>}
       <div className="seller">{p.stores>1?p.stores+" stores, cheapest at ":"Seller: "}<b>{best.merchant}</b></div>
       <div className="actions"><button className="chip" aria-expanded={isOpen} onClick={()=>setOpen(isOpen?"":p.key)}>{isOpen?"Hide":"Prices & versions"}</button><label className="compareLabel"><input type="checkbox" checked={picked.includes(p.key)} disabled={!picked.includes(p.key)&&picked.length>=3} onChange={()=>toggle(p.key)}/> Compare</label></div>
       {isOpen&&<div className="detail">
        {p.offers.map(o=><div className="sourceRow" key={o.id}><span>{o.merchant}: <b>{money(o.newPrice,o.currency)}</b></span><a href={o.url} target="_blank" rel="noreferrer">Go to store ↗</a></div>)}
        {versions.length>0&&<><h4>Other {p.brand} versions</h4>{versions.slice(0,5).map(v=><div className="sourceRow" key={v.key}><span>{v.name}</span><a href={v.offers[0].url} target="_blank" rel="noreferrer">{money(v.lowest,v.currency)} ↗</a></div>)}</>}
       </div>}
       <a className="dealButton" href={best.url} target="_blank" rel="noreferrer">Buy at {best.merchant} ↗</a>
       <p className="disclaimer">Confirm price and availability with the seller.</p>
      </div>
     </article>;})}</div>}

   {data&&<section className="sourceList"><h3>Retailer collection status</h3>{data.sources.map(s=><div className="sourceRow" key={s.source}><span>{s.source}</span><span>{s.status==="collected"?"Collected "+s.count+" offers":s.status==="blocked_or_unavailable"?"Blocked or unavailable"+(s.note?" ("+s.note+")":""):s.status==="not_integrated"?"Integration pending":s.status==="not_configured_for_category"?"No category feed configured":"No matching promotions found"}</span></div>)}</section>}
  <section className="how" id="how"><div className="eyebrow">Simple and transparent</div><h2>One place to discover. The seller to purchase.</h2><div className="howGrid"><div><b>01</b><h3>Choose what you need</h3><p>Browse categories and specific product types.</p></div><div><b>02</b><h3>Compare promotions</h3><p>See individual offers from different retailers together.</p></div><div><b>03</b><h3>Buy from the original store</h3><p>Follow the link to the retailer or brand. PromoFinder does not process payments.</p></div></div></section>
  </section>
  <footer className="footer"><div className="wrap">PromoFinder · Independent promotion discovery. Always confirm the final price, stock and promotion dates with the seller.</div></footer>
  <nav className="bottomnav" aria-label="Quick navigation"><a href="#top">Home</a><a href="#categories">Explore</a><button onClick={openSaved}>Saved{saved.length>0&&<i>{saved.length}</i>}</button><a href="#how">Help</a></nav>
 </main>;
}
