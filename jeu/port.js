"use strict";
const $=id=>document.getElementById(id);
const canvas=$("jeu"), accueil=$("accueil"), attente=$("attente");
let active=false, failed=false, started=false;
function status(message,percent){
  attente.hidden=false;
  $("phase").textContent=message;
  $("jauge").value=percent;
}
function fail(msg){
  if(failed)return;
  failed=true;
  status(msg,0);
  $("jauge").hidden=true;
  $("retour").hidden=false;
}
$("retour").onclick=()=>location.reload();
$("grand").onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await $("ecran").requestFullscreen();
  } catch { $("grand").hidden=true; }
  canvas.focus();
};
function orient(){
  if(!started||failed)return;
  if(innerWidth<innerHeight){
    status("Tourne ton écran à l’horizontale pour jouer.",1);
  } else if(!active){
    attente.hidden=true;
    canvas.focus();
  }
}
window.addEventListener("resize",orient);
window.rivageProgress=(n,total,state)=>{
  if(failed)return;
  active=true;
  if(state===1)return fail("Téléchargement interrompu. Vérifie ta connexion puis réessaie.");
  if(state===0)status(started?"Arrivée des duellistes…":"Préparation du héros…",started?n/total:.95+.05*n/total);
  if(state===2){
    active=false;
    started=true;
    accueil.hidden=true;
    $("grand").hidden=!document.fullscreenEnabled;
    orient();
  }
};
$("go").onclick=async()=>{
  if(!window.WebAssembly||!document.createElement("canvas").getContext("webgl2")){
    fail("Ce jeu demande WebGL 2 et WebAssembly. Essaie un navigateur récent avec l’accélération graphique activée.");
    return;
  }
  $("go").disabled=true;
  active=true;
  status("Ouverture des huit rives…",.01);
  try{
    const manifest=await fetch("version.json",{cache:"no-store"});
    if(!manifest.ok)throw Error();
    const {base}=await manifest.json();
    const script=document.createElement("script");
    await new Promise((ok,no)=>{
      script.onload=ok;script.onerror=no;script.src=base+".loader.js";
      document.body.appendChild(script);
    });
    await createUnityInstance(canvas,{
      dataUrl:base+".data",frameworkUrl:base+".framework.js",codeUrl:base+".wasm",
      streamingAssetsUrl:"StreamingAssets",companyName:"Millennium",productName:"Millennium Chronicles",
      productVersion:base.split("/").pop(),devicePixelRatio:Math.min(devicePixelRatio,1.5),
      autoSyncPersistentDataPath:true,
      showBanner:(message,type)=>{
        if(type==="error"){console.error(message);fail("Le jeu n’a pas pu démarrer sur cet appareil.");}
        else console.warn(message);
      }
    },fraction=>{
      if(!started&&!failed)status("Chargement du monde · "+Math.round(fraction*95)+" %",fraction*.95);
    });
  }catch(error){
    console.error(error);
    fail("Le chargement a été interrompu. Réessaie avec une connexion stable.");
  }
};

// Synchroniser le curseur Unity quand un clic arrive sans survol préalable.
canvas.addEventListener("mousedown",event=>{
  if(!started||event.button!==0||document.pointerLockElement)return;
  canvas.dispatchEvent(new MouseEvent("mousemove",{
    bubbles:true,view:window,clientX:event.clientX,clientY:event.clientY,
    screenX:event.screenX,screenY:event.screenY,buttons:0
  }));
},true);
