// Build refresh 2027-01-02: preserve the current website/WebView integration for regression testing.
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Notifications from 'expo-notifications';

// Android polish bundle: adaptive login gate, responsive buttons, and refreshed startup screen.
const SITE_URL = 'https://yasny-dom.onrender.com/';
const SITE_HOST = 'yasny-dom.onrender.com';
const PUSH_IDENTITY_BRIDGE = `
(function(){
 if(window.__ydFcmBridgeStarted)return;window.__ydFcmBridgeStarted=true;
 function phoneKey(v){let p=String(v||'').replace(/\\D/g,'');if(p.length===11&&p.startsWith('80'))p='375'+p.slice(2);return p}
 function identity(){try{var ms=(typeof MS!=='undefined'&&MS.session)||window.MS?.session||null;var s=(ms&&ms.role==='master')?ms:((typeof session!=='undefined'&&session)||window.session||ms);if(!s)return null;var admins=['admin','superadmin','deputy','ops_manager','finance_manager','quality_manager'];var role=s.role==='master'?'master':admins.includes(String(s.role||''))?'admin':'client';var arr=role==='master'?(typeof staff!=='undefined'?staff:[]):role==='admin'?(window._dbAdmins|| (typeof users!=='undefined'?users:[])):(typeof users!=='undefined'?users:[]);var u=Array.from(arr||[]).find(function(x){return phoneKey(x.phone)===phoneKey(s.phone)})||null;if(!u&&typeof window.me==='function')u=window.me();var phone=String(s.phone||u?.phone||''),credential=String(u?.pass||u?.password||u?.pass_hash||'');if(!phone||!credential)return null;return{phone:phone,role:role,credential_hash:credential}}catch(e){return null}}
 var last='';setInterval(function(){var w=identity();if(!w)return;var k=w.phone+'|'+w.role+'|'+w.credential_hash;if(k===last)return;last=k;try{window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:'YD_FCM_IDENTITY',identity:w}))}catch(e){}},1800);
})();
true;
`;

const ACTIVATE_APK_ASSETS = `
(function(){
 try{
  if(!document.documentElement)return;
  document.documentElement.classList.add('yd-apk-app');
  document.querySelectorAll('[data-yd-apk-only]').forEach(function(node){
   if(node.tagName==='LINK'){
    node.disabled=false;
    node.media='all';
   }else if(node.tagName==='SCRIPT' && node.type==='text/plain' && !node.hasAttribute('data-yd-apk-activated')){
    node.setAttribute('data-yd-apk-activated','1');
    var script=document.createElement('script');
    var src=node.getAttribute('src');
    if(src)script.src=src;
    script.async=false;
    node.parentNode.replaceChild(script,node);
   }
  });
 }catch(e){}
})();
true;
`;

const HIDE_NATIVE_DOWNLOAD = `
(function () {
  window.__YD_NATIVE_APP__ = true;
  function earlyAuthGate(){
    try{
      if(document.documentElement) document.documentElement.classList.add('yd-native-app');
      if(document.body) document.body.classList.add('yd-native-app','yd-native-auth-locked');
      if(document.head && !document.getElementById('yd-native-early-auth-style')){
        var earlyStyle=document.createElement('style');
        earlyStyle.id='yd-native-early-auth-style';
        earlyStyle.textContent=[
          'body.yd-native-auth-locked #page-home,body.yd-native-auth-locked #page-services,body.yd-native-auth-locked #page-booking,body.yd-native-auth-locked .topbar,body.yd-native-auth-locked .subhead-bar,body.yd-native-auth-locked .bnav,body.yd-native-auth-locked .bottom-nav,body.yd-native-auth-locked footer{display:none!important}',
          'body.yd-native-auth-locked #page-account{display:block!important;visibility:visible!important;min-height:100dvh!important}',
          'body.yd-native-auth-locked #page-account #accountAuthInline{display:block!important;visibility:visible!important;opacity:1!important}',
          'body.yd-native-auth-locked #page-account .section>*:not(#accountAuthInline){display:none!important}'
        ].join('');
        document.head.appendChild(earlyStyle);
      }
      return !!document.body;
    }catch(e){return false;}
  }
  earlyAuthGate();
  if(document.documentElement){
    var earlyAuthObserver=new MutationObserver(function(){
      if(earlyAuthGate()) earlyAuthObserver.disconnect();
    });
    earlyAuthObserver.observe(document.documentElement,{childList:true,subtree:true});
  }
  function install() {
    try {
      if (!document.documentElement) return false;
      if (document.body) document.body.classList.add('yd-native-app');
      var css = [
        '#ydAndroidDownload,#ydInstallOverlay,#ydLaunch{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important}',
        'body.yd-native-app .topbar{position:sticky!important;top:0!important;z-index:100!important;display:grid!important;grid-template-columns:46px minmax(0,1fr) auto!important;gap:8px!important;align-items:center!important;width:calc(100% - 16px)!important;box-sizing:border-box!important;margin:8px!important;padding:10px 12px!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:26px!important;background:linear-gradient(115deg,#102b27 0%,#174b3c 52%,#203b36 100%)!important;box-shadow:0 10px 28px rgba(13,49,38,.24),inset 0 1px 0 rgba(255,255,255,.14)!important}',
        'body.yd-native-app .avatar-btn{width:36px!important;height:36px!important;margin:0!important;border:2px solid rgba(220,255,198,.9)!important;border-radius:50%!important;box-shadow:0 4px 14px rgba(0,0,0,.2)!important}',
        'body.yd-native-app .addrbtn{min-width:0!important;min-height:42px!important;display:flex!important;gap:7px!important;align-items:center!important;justify-content:flex-start!important;box-sizing:border-box!important;padding:8px 11px!important;border:1px solid rgba(255,255,255,.17)!important;border-radius:999px!important;background:rgba(255,255,255,.11)!important;color:#fff!important;font-size:13px!important;font-weight:750!important}',
        'body.yd-native-app .addrbtn .ic{width:17px!important;height:17px!important;flex:0 0 17px!important;color:#d7ff9a!important}',
        'body.yd-native-app .addrbtn .txt{min-width:0!important;max-width:100%!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}',
        'body.yd-native-app .points-pill{min-height:44px!important;display:flex!important;align-items:center!important;gap:7px!important;box-sizing:border-box!important;padding:7px 11px!important;border:1px solid rgba(255,231,163,.55)!important;border-radius:999px!important;background:linear-gradient(135deg,#f6d477,#e6a93c)!important;color:#34230b!important;box-shadow:0 5px 16px rgba(220,164,58,.24)!important}',
        'body.yd-native-app .points-star{width:25px!important;height:25px!important;flex:0 0 25px!important}',
        'body.yd-native-app .points-copy{display:flex!important;flex-direction:column!important;line-height:1.05!important}',
        'body.yd-native-app .points-copy b{font-size:15px!important}',
        'body.yd-native-app .points-copy small{font-size:9px!important;letter-spacing:.02em!important}',
        '@media(max-width:380px){body.yd-native-app .topbar{grid-template-columns:40px minmax(0,1fr) auto!important;gap:5px!important;padding:8px!important}body.yd-native-app .avatar-btn{width:34px!important;height:34px!important}body.yd-native-app .addrbtn{gap:4px!important;padding:7px 7px!important;font-size:11px!important}body.yd-native-app .points-pill{gap:4px!important;padding:6px 7px!important}}',
        'body.yd-native-app .wrap{width:100%!important;max-width:none!important;margin:0!important;padding:8px 10px calc(92px + env(safe-area-inset-bottom))!important}',
        'body.yd-native-app #page-home>.nybanner{margin:4px 0 10px!important;border-radius:18px!important}',
        'body.yd-native-app #page-home>.hero{position:relative!important;display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:10px!important;margin:0 0 12px!important;padding:clamp(20px,5vw,28px)!important;min-height:0!important;border-radius:28px!important;background:radial-gradient(ellipse at 92% 8%,rgba(215,255,114,.22),transparent 36%),radial-gradient(ellipse at 0% 100%,rgba(94,211,177,.18),transparent 42%),linear-gradient(145deg,#0b201d 0%,#124637 54%,#1d6a50 100%)!important;box-shadow:0 18px 42px rgba(8,45,34,.2)!important}',
        'body.yd-native-app #page-home>.hero .brandline{display:none!important}',
        'body.yd-native-app #page-home>.hero .eyebrow{display:inline-flex!important;align-items:center!important;align-self:start!important;padding:7px 11px!important;border:1px solid rgba(215,255,114,.28)!important;border-radius:999px!important;background:rgba(215,255,114,.09)!important;color:#d7ff9a!important;font-size:10px!important;letter-spacing:.13em!important}',
        'body.yd-native-app #page-home>.hero h1{max-width:620px!important;margin:8px 0 12px!important;font-size:clamp(34px,9vw,48px)!important;line-height:.99!important;letter-spacing:-.055em!important;text-wrap:balance!important}',
        'body.yd-native-app #page-home>.hero p{max-width:560px!important;margin:0!important;color:rgba(239,250,242,.82)!important;font-size:14px!important;line-height:1.55!important}',
        'body.yd-native-app #page-home>.hero .stats{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:7px!important;margin:16px 0 0!important}',
        'body.yd-native-app #page-home>.hero .stats span{min-width:0!important;padding:10px 8px!important;border:1px solid rgba(255,255,255,.13)!important;border-radius:15px!important;background:rgba(255,255,255,.075)!important;color:rgba(240,250,243,.72)!important;font-size:10px!important}',
        'body.yd-native-app #page-home>.hero .stats b{font-size:15px!important;letter-spacing:-.03em!important}',
        'body.yd-native-app #page-home>.hero .art{width:min(72%,260px)!important;max-height:160px!important;justify-self:end!important;margin:-4px 0 -12px!important;opacity:.92!important}',
        'body.yd-native-app #page-home>.hero .cta{margin:8px 0 0!important}',
        'body.yd-native-app #page-home>.hero .cta .btn{width:100%!important;min-height:54px!important;border-radius:17px!important;background:linear-gradient(115deg,#d7ff72,#a9ed9b)!important;color:#102b22!important;font-size:15px!important;font-weight:900!important;box-shadow:0 10px 24px rgba(0,0,0,.2)!important}',
        'body.yd-native-app #page-home>.hero .trust{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px!important;margin:12px 0 0!important}',
        'body.yd-native-app #page-home>.hero .trust button{min-height:48px!important;padding:9px!important;border-radius:14px!important;background:rgba(255,255,255,.09)!important;font-size:10px!important}',
        'body.yd-native-app #page-home>.section{margin:12px 0!important;padding:0!important}',
        'body.yd-native-app #page-home .head{margin:0 2px 10px!important}',
        'body.yd-native-app #page-home .head h2{font-size:21px!important;letter-spacing:-.04em!important}',
        'body.yd-native-app #page-home .head p{font-size:12px!important;line-height:1.4!important}',
        'body.yd-native-app #page-home .acc{margin:8px 0!important;border-radius:18px!important;box-shadow:0 5px 18px rgba(16,35,28,.06)!important}',
        'body.yd-native-app #page-home .acc-head{min-height:68px!important;padding:12px!important}',
        'body.yd-native-app #page-account{min-height:calc(100dvh - 130px)!important}',
        'body.yd-native-app #page-account #accountHeading{display:none!important;visibility:hidden!important;pointer-events:none!important}',
         'body.yd-native-app #page-account #clientPanel{display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important}',
         'body.yd-native-app.yd-native-account-page footer{display:none!important;visibility:hidden!important}',
        'body.yd-native-app #page-account>.section{width:100%!important;min-height:calc(100dvh - 130px)!important;margin:0!important;padding:8px 0 24px!important}',
        'body.yd-native-app #page-account #accountHeading{position:relative!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:center!important;gap:22px!important;min-height:calc(100dvh - 190px)!important;margin:0 0 14px!important;padding:clamp(24px,7vw,38px)!important;overflow:hidden!important;border:1px solid rgba(215,255,114,.2)!important;border-radius:30px!important;color:#f4fff7!important;background:radial-gradient(circle at 88% 8%,rgba(215,255,114,.22),transparent 32%),radial-gradient(circle at 0% 100%,rgba(90,209,171,.2),transparent 42%),linear-gradient(145deg,#0a211d,#124a39 58%,#1b654b)!important;box-shadow:0 20px 50px rgba(10,48,36,.22)!important}',
        'body.yd-native-app #page-account #accountHeading:after{content:"✦";position:absolute;right:24px;top:18px;color:rgba(215,255,114,.55);font-size:62px;line-height:1;pointer-events:none}',
        'body.yd-native-app #page-account #accountHeading h2{color:#fff!important;font-size:clamp(30px,8vw,42px)!important;line-height:1.04!important;letter-spacing:-.055em!important}',
        'body.yd-native-app #page-account #accountHeading #welcome{margin:10px 0 0!important;color:rgba(237,250,241,.78)!important;font-size:15px!important;line-height:1.5!important}',
        'body.yd-native-app #page-account .account-actions-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important;width:100%!important}',
        'body.yd-native-app #page-account .account-action{display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:10px!important;min-height:58px!important;padding:12px!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:17px!important;background:rgba(255,255,255,.09)!important;color:#f5fff7!important;font-size:13px!important;font-weight:800!important;backdrop-filter:blur(12px)!important}',
        'body.yd-native-app #page-account .account-action .aa-ic{width:21px!important;height:21px!important;color:#d7ff9a!important}',
        'body.yd-native-app #page-account .account-action.logout-action{background:rgba(255,120,120,.1)!important;color:#ffd9d4!important;border-color:rgba(255,160,150,.22)!important}',
        'body.yd-native-app #page-account #clientPanel>article.card{margin-top:10px!important;border-radius:20px!important;padding:16px!important}',
        '@media(max-width:380px){body.yd-native-app #page-home>.hero{padding:18px!important;border-radius:23px!important}body.yd-native-app #page-home>.hero .stats{gap:5px!important}body.yd-native-app #page-home>.hero .stats span{padding:8px 6px!important;font-size:9px!important}body.yd-native-app #page-home>.hero .stats b{font-size:13px!important}body.yd-native-app #page-account #accountHeading{min-height:calc(100dvh - 180px)!important;padding:22px 18px!important;border-radius:24px!important}body.yd-native-app #page-account .account-action{min-height:54px!important;padding:10px!important;font-size:12px!important}}',
        'body.yd-native-app{background:#f5f8f5!important;color:#19352b!important}',
        'body.yd-native-app .topbar{background:linear-gradient(120deg,#ffffff,#edf7ef)!important;border:1px solid #dce9df!important;box-shadow:0 6px 22px rgba(30,75,52,.09)!important}',
        'body.yd-native-app .addrbtn{background:#f1f7f2!important;border:1px solid #d9e7dc!important;color:#214b38!important}',
        'body.yd-native-app .addrbtn .ic{color:#26764e!important}',
        'body.yd-native-app #page-home>.hero{background:radial-gradient(ellipse at 92% 8%,rgba(190,225,129,.38),transparent 36%),linear-gradient(145deg,#ffffff 0%,#edf7ef 58%,#e0f1e5 100%)!important;border:1px solid #dceade!important;box-shadow:0 12px 30px rgba(33,91,58,.09)!important;color:#173b2b!important}',
        'body.yd-native-app #page-home>.hero .eyebrow{background:#e8f4e9!important;border-color:#cfe4d2!important;color:#32734a!important}',
        'body.yd-native-app #page-home>.hero h1{color:#173b2b!important}',
        'body.yd-native-app #page-home>.hero p{color:#5d7164!important}',
        'body.yd-native-app #page-home>.hero .stats span{background:#fff!important;border-color:#dce9df!important;color:#607568!important;box-shadow:0 3px 12px rgba(30,75,52,.04)!important}',
        'body.yd-native-app #page-home>.hero .cta .btn{background:linear-gradient(115deg,#26764e,#3e9865)!important;color:#fff!important;box-shadow:0 8px 18px rgba(38,118,78,.18)!important}',
        'body.yd-native-app #page-home>.hero .trust button{background:#fff!important;border:1px solid #dce9df!important;color:#315b43!important}',
        'body.yd-native-app #page-account #accountHeading{background:radial-gradient(circle at 88% 8%,rgba(190,225,129,.3),transparent 32%),linear-gradient(145deg,#ffffff,#edf7ef 60%,#e2f1e5)!important;border:1px solid #d9e9dc!important;color:#193b2b!important;box-shadow:0 12px 30px rgba(33,91,58,.09)!important}',
        'body.yd-native-app #page-account #accountHeading:after{color:rgba(48,126,76,.18)!important}',
        'body.yd-native-app #page-account #accountHeading h2{color:#173b2b!important}',
        'body.yd-native-app #page-account #accountHeading #welcome{color:#607568!important}',
        'body.yd-native-app #page-account .account-action{background:#fff!important;border:1px solid #dce9df!important;color:#234b35!important;box-shadow:0 4px 14px rgba(30,75,52,.05)!important;backdrop-filter:none!important}',
        'body.yd-native-app #page-account .account-action .aa-ic{color:#328153!important}',
        'body.yd-native-app #page-account .account-action.logout-action{background:#fff7f5!important;color:#a94f46!important;border-color:#f0d9d5!important}',
        'body.yd-native-app #page-home .acc{background:#fff!important;border:1px solid #e3ece5!important}',
        'body.yd-native-app #page-home .acc-head{color:#244b36!important}',
      ].join('');
      var style=document.getElementById('yd-native-app-style');
      if(!style){style=document.createElement('style');style.id='yd-native-app-style';(document.head||document.documentElement).appendChild(style);}
      var extraCss = [
        'body.yd-native-auth-locked .topbar,body.yd-native-auth-locked .subhead-bar,body.yd-native-auth-locked .bottom-nav,body.yd-native-auth-locked .bnav{display:none!important}',
        'body.yd-native-auth-locked nav#bnav,body.yd-native-auth-locked #bnav,body.yd-native-auth-locked .mobile-nav,body.yd-native-auth-locked .mobile-bottom-nav,body.yd-native-auth-locked .bottom-menu,body.yd-native-auth-locked .bottom-bar,body.yd-native-auth-locked .app-bottom-nav,body.yd-native-auth-locked [class*="bottom-nav"],body.yd-native-auth-locked [class*="bottom-menu"],body.yd-native-auth-locked [class*="tabbar"],body.yd-native-account-page nav#bnav,body.yd-native-account-page #bnav,body.yd-native-account-page .mobile-nav,body.yd-native-account-page .mobile-bottom-nav,body.yd-native-account-page .bottom-menu,body.yd-native-account-page .bottom-bar,body.yd-native-account-page .app-bottom-nav,body.yd-native-account-page [class*="bottom-nav"],body.yd-native-account-page [class*="bottom-menu"],body.yd-native-account-page [class*="tabbar"]{display:none!important;visibility:hidden!important;pointer-events:none!important;height:0!important;min-height:0!important}',
        'body.yd-native-app #ydTelegramAcc,body.yd-native-app #ydTgSetBox{display:none!important;visibility:hidden!important;height:0!important;margin:0!important;padding:0!important;border:0!important}',
        'body.yd-native-app #settingsModal .modalhead{display:flex!important;align-items:center!important;gap:12px!important}',
        'body.yd-native-app #settingsModal .modalhead h3{display:flex!important;align-items:center!important;gap:10px!important;line-height:1.15!important;margin:0!important}',
        'body.yd-native-app #settingsModal .modalhead h3 .ic{width:24px!important;height:24px!important;flex:0 0 24px!important;display:block!important}',
        'body.yd-native-app #settingsModal .acc{position:relative!important;overflow:hidden!important;border-radius:22px!important;background:linear-gradient(145deg,#fff,#f3faf4)!important;border:1px solid #dcebe0!important;box-shadow:0 7px 20px rgba(30,90,54,.07)!important;transition:transform .22s ease,box-shadow .22s ease!important}',
        'body.yd-native-app #settingsModal .acc:after{content:""!important;position:absolute!important;right:18px!important;top:18px!important;width:7px!important;height:7px!important;background:#b9df83!important;transform:rotate(45deg)!important;border-radius:2px!important;opacity:.8!important;animation:ydSparkle 2.8s ease-in-out infinite!important;pointer-events:none!important}',
        'body.yd-native-app #settingsModal .acc-ico{position:relative!important;display:grid!important;place-items:center!important;width:54px!important;height:54px!important;flex:0 0 54px!important;border-radius:19px!important;background:linear-gradient(145deg,#f1fae9,#e1f1df)!important;border:1px solid #d7e9d4!important;box-shadow:0 5px 13px rgba(40,112,68,.10)!important;animation:ydIconFloat 3.8s ease-in-out infinite!important}',
        'body.yd-native-app #settingsModal .acc-ico .ic{width:25px!important;height:25px!important;color:#28794e!important}',
        'body.yd-native-app #settingsModal .acc:nth-of-type(2n) .acc-ico{animation-delay:-1.3s!important}',
        'body.yd-native-app #settingsModal .acc:nth-of-type(3n) .acc-ico{animation-delay:-2.1s!important}',
        'body.yd-native-app .account-action{position:relative!important;overflow:hidden!important;transition:transform .2s ease,box-shadow .2s ease!important}',
        'body.yd-native-app .account-action .aa-ic{width:25px!important;height:25px!important;padding:7px!important;box-sizing:content-box!important;border-radius:13px!important;background:linear-gradient(145deg,#f1fae9,#e0f0df)!important;box-shadow:0 3px 9px rgba(40,112,68,.09)!important;animation:ydIconFloat 4s ease-in-out infinite!important}',
        'body.yd-native-app .account-action:nth-child(2n) .aa-ic{animation-delay:-1.6s!important}',
        '@keyframes ydIconFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}',
        '@keyframes ydSparkle{0%,100%{opacity:.25;transform:rotate(45deg) scale(.7)}50%{opacity:1;transform:rotate(135deg) scale(1.25)}}',
        'body.yd-native-app .avatar-btn{width:48px!important;height:48px!important;min-width:48px!important;max-width:48px!important;aspect-ratio:1/1!important;flex:0 0 48px!important;display:grid!important;place-items:center!important;overflow:hidden!important;border-radius:50%!important;clip-path:circle(50%)!important}',
        'body.yd-native-app .avatar-btn:before,body.yd-native-app .avatar-btn:after,body.yd-native-app .avatar-btn .online-dot,body.yd-native-app .avatar-btn .status-dot,body.yd-native-app .avatar-btn .presence-dot{display:none!important;content:none!important;visibility:hidden!important}',
        'body.yd-native-app #bnav{position:fixed!important;left:0!important;right:0!important;bottom:0!important;z-index:999!important;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;align-items:stretch!important;gap:3px!important;min-height:82px!important;height:auto!important;padding:7px 10px calc(10px + env(safe-area-inset-bottom))!important;box-sizing:border-box!important;background:rgba(255,255,255,.97)!important;border-top:1px solid #e1ece4!important;box-shadow:0 -8px 28px rgba(30,75,52,.09)!important;backdrop-filter:blur(18px)!important}',
        'body.yd-native-app #bnav>button{display:grid!important;grid-template-rows:25px auto!important;align-content:center!important;justify-items:center!important;align-items:center!important;gap:4px!important;width:100%!important;min-width:0!important;min-height:62px!important;height:auto!important;max-height:none!important;margin:0!important;padding:7px 2px 6px!important;border:0!important;border-radius:17px!important;background:transparent!important;color:#607568!important;font-size:11px!important;font-weight:750!important;line-height:1.15!important;white-space:normal!important;overflow:visible!important}',
        'body.yd-native-app #bnav>button.active{background:#e8f8f2!important;color:#174b3a!important}',
        'body.yd-native-app #bnav>button .ic,body.yd-native-app #bnav>button svg{display:block!important;width:23px!important;height:23px!important;min-width:23px!important;max-width:23px!important;grid-row:1!important;stroke-width:1.9!important}',
        'body.yd-native-app #bnav>button span{display:block!important;grid-row:2!important;width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;max-height:none!important;overflow:visible!important;text-overflow:clip!important;white-space:nowrap!important;text-align:center!important;font-size:10px!important;line-height:1.15!important;letter-spacing:-.02em!important}',
        'body.yd-native-app #bnavIndicator{display:none!important}',
        'body.yd-native-app .promo-dots{position:absolute!important;left:0!important;right:0!important;bottom:12px!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;height:12px!important}',
        'body.yd-native-app .promo-dots button,body.yd-native-app .promo-dots button.on{width:7px!important;height:7px!important;min-width:7px!important;max-width:7px!important;min-height:7px!important;padding:0!important;margin:0!important;border:0!important;border-radius:50%!important;background:rgba(255,255,255,.55)!important;transform:none!important;box-shadow:none!important}',
        'body.yd-native-app .promo-dots button.on{background:#fff!important;box-shadow:0 0 0 2px rgba(255,255,255,.25)!important}',
        'body.yd-native-app #ydQuizSection{margin:18px 0 24px!important;padding:16px!important;border:1px solid #dcebe0!important;border-radius:24px!important;background:linear-gradient(145deg,#fff,#f3faf4)!important;box-shadow:0 10px 26px rgba(31,83,53,.07)!important}',
        'body.yd-native-app #ydQuizSection .head,body.yd-native-app #ydQuizSection>.head{margin:0 0 10px!important}',
        'body.yd-native-app #ydQuizSection h2,body.yd-native-app #ydQuizSection h3{font-size:clamp(20px,5.5vw,25px)!important;line-height:1.15!important;margin:0 0 6px!important}',
        'body.yd-native-app #ydQuizSection .yd-quiz-sub{font-size:12px!important;line-height:1.4!important;margin:0 0 10px!important}',
        'body.yd-native-app #ydQuizSection .quiz-step{padding:12px!important;border:1px solid #e1ece3!important;border-radius:17px!important;background:#f8fcf8!important}',
        'body.yd-native-app #ydQuizSection .quiz-step p{margin:7px 0!important;font-size:13px!important;line-height:1.35!important}',
        'body.yd-native-app #ydQuizSection .yd-quiz-options{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}',
        'body.yd-native-app #ydQuizSection .quiz-btn{min-height:46px!important;padding:9px 10px!important;border-radius:13px!important;background:#fff!important;border:1px solid #d8e8dc!important;color:#214c35!important;font-size:12px!important;line-height:1.2!important;box-shadow:0 3px 9px rgba(30,80,48,.04)!important}',
        'body.yd-native-app #ydQuizSection .yd-quiz-actions{gap:8px!important;margin-top:10px!important}',
        'body.yd-native-app #ydQuizSection .yd-quiz-progress{margin:6px 0!important;font-size:11px!important}',
        'body.yd-native-app .checkline{display:flex!important;align-items:center!important;gap:11px!important;min-height:48px!important;margin:10px 0!important;padding:11px 13px!important;border:1px solid #e0ebe2!important;border-radius:15px!important;background:#fff!important;color:#244b36!important;box-shadow:0 3px 10px rgba(30,80,48,.035)!important}',
        'body.yd-native-app .checkline input[type=checkbox]{appearance:none!important;-webkit-appearance:none!important;display:inline-grid!important;place-items:center!important;width:22px!important;height:22px!important;min-width:22px!important;min-height:22px!important;margin:0!important;padding:0!important;border:1.7px solid #a9cbb2!important;border-radius:50%!important;background:#fff!important;accent-color:#28794e!important;flex:0 0 22px!important}',
        'body.yd-native-app .checkline input[type=checkbox]:checked{border-color:#28794e!important;background:#28794e!important;box-shadow:inset 0 0 0 5px #fff!important}',
        'body.yd-native-app .checkline:has(input[type=checkbox]:checked){background:#f5fbf6!important;border-color:#cfe3d3!important;color:#244b36!important}',
        'body.yd-native-app .checkline span{color:inherit!important}',
        'body.yd-native-app .checkline.prio-toggle,body.yd-native-app .checkline.points-toggle{background:#fff!important;color:#244b36!important;border-color:#dcebe0!important}',
        'body.yd-native-app .checkline.prio-toggle:has(input:checked),body.yd-native-app .checkline.points-toggle:has(input:checked){background:#f3faf4!important;color:#244b36!important}',
        'body.yd-native-app #page-booking .field,body.yd-native-app #page-booking .step{margin-top:16px!important;margin-bottom:12px!important}',
        'body.yd-native-app #page-booking .card,body.yd-native-app #page-booking .booking,body.yd-native-app #page-booking .summary{margin-top:14px!important}',
        '@media(max-width:390px){body.yd-native-app #bnav{padding-left:6px!important;padding-right:6px!important;gap:2px!important;min-height:78px!important}body.yd-native-app #bnav>button{font-size:9px!important;min-height:58px!important;padding-left:1px!important;padding-right:1px!important}body.yd-native-app #bnav>button span{font-size:9px!important}body.yd-native-app #ydQuizSection{padding:12px!important;margin:14px 0 20px!important}body.yd-native-app #ydQuizSection .yd-quiz-options{grid-template-columns:1fr!important}}',
        'body.yd-native-auth-locked #page-home,body.yd-native-auth-locked #page-services,body.yd-native-auth-locked #page-booking{display:none!important}',
        'body.yd-native-auth-locked #page-account{display:block!important;min-height:100dvh!important}',
        'body.yd-native-auth-locked #page-account #accountAuthInline{display:block!important;visibility:visible!important;opacity:1!important}',
        'body.yd-native-auth-locked #page-account #accountHeading,body.yd-native-auth-locked #page-account #clientPanel,body.yd-native-auth-locked #page-account #adminPanel,body.yd-native-auth-locked #page-account .account-actions-grid,body.yd-native-auth-locked #page-account .account-action,body.yd-native-auth-locked .avatar-btn{display:none!important;visibility:hidden!important;pointer-events:none!important}',

        'body.yd-native-app{background:#f4f8f5!important;color:#18392b!important}',
        'body.yd-native-app .topbar{display:grid!important;grid-template-columns:52px minmax(0,1fr) auto!important;align-items:center!important;gap:10px!important;width:calc(100% - 20px)!important;max-width:760px!important;margin:10px auto!important;padding:9px 13px!important;border-radius:999px!important;border:1px solid #dcebe0!important;background:linear-gradient(115deg,#fff 0%,#f2faf4 55%,#e8f5eb 100%)!important;box-shadow:0 10px 28px rgba(27,83,53,.12),inset 0 1px 0 #fff!important}',
        'body.yd-native-app .avatar-btn{width:46px!important;height:46px!important;border:2px solid #cde7d2!important;box-shadow:0 3px 12px rgba(30,90,54,.12)!important}',
        'body.yd-native-app .addrbtn{min-width:0!important;min-height:44px!important;padding:9px 14px!important;border:1px solid #d8e9dc!important;border-radius:999px!important;background:#fff!important;color:#24563a!important;font-size:13px!important;font-weight:800!important;box-shadow:0 3px 10px rgba(25,75,45,.05)!important}',
        'body.yd-native-app .addrbtn .ic{color:#39885a!important}',
        'body.yd-native-app .points-pill{min-height:46px!important;padding:7px 13px!important;border:1px solid #f1d58c!important;border-radius:999px!important;background:linear-gradient(135deg,#fff5ce,#f8d879)!important;color:#684510!important;box-shadow:0 5px 15px rgba(190,143,45,.16)!important}',
        'body.yd-native-app .points-star{width:26px!important;height:26px!important}',
        'body.yd-native-app .subhead-bar{background:linear-gradient(180deg,#f4f8f5,#f4f8f5)!important;border:0!important;box-shadow:none!important}',
        'body.yd-native-app .subhead{width:100%!important;max-width:none!important;min-height:66px!important;padding:8px 16px!important;background:#fff!important;border:1px solid #e3eee5!important;border-radius:0 0 24px 24px!important;box-shadow:0 7px 22px rgba(27,83,53,.07)!important}',
        'body.yd-native-app .subhead .brand{color:#1d5034!important}',
        'body.yd-native-app .subhead .brand .logo rect{fill:#28784d!important}',
        'body.yd-native-app .subhead .brand .logo path{stroke:#eaffd0!important}',
        'body.yd-native-app .wrap{width:100%!important;max-width:none!important;margin:0!important;padding:7px 10px calc(88px + env(safe-area-inset-bottom))!important}',
        'body.yd-native-app #page-home>.nybanner{margin:3px 0 9px!important;padding:10px 12px!important;border-radius:16px!important}',
        'body.yd-native-app #page-home>.hero{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:8px!important;margin:0 0 12px!important;padding:clamp(18px,4.8vw,26px)!important;min-height:0!important;border-radius:27px!important;border:1px solid #d9eadd!important;background:radial-gradient(circle at 90% 4%,rgba(190,229,148,.34),transparent 30%),linear-gradient(145deg,#fff 0%,#f1faf3 58%,#e4f4e8 100%)!important;box-shadow:0 14px 34px rgba(29,91,55,.10)!important;color:#173c29!important}',
        'body.yd-native-app #page-home>.hero .eyebrow{background:#e8f6e9!important;border:1px solid #d2e9d4!important;color:#36784a!important}',
        'body.yd-native-app #page-home>.hero h1{color:#173c29!important;font-size:clamp(34px,8.5vw,47px)!important;line-height:1!important;letter-spacing:-.055em!important}',
        'body.yd-native-app #page-home>.hero p{color:#5d7464!important;font-size:14px!important;line-height:1.5!important}',
        'body.yd-native-app #page-home>.hero .stats span{background:#fff!important;border:1px solid #e1eee3!important;color:#63786a!important;box-shadow:0 4px 12px rgba(35,90,55,.045)!important}',
        'body.yd-native-app #page-home>.hero .stats b{color:#215b38!important}',
        'body.yd-native-app #page-home>.hero .art{width:min(68%,240px)!important;max-height:142px!important;margin:-2px 0 -8px!important}',
        'body.yd-native-app #page-home>.hero .cta .btn{min-height:54px!important;border-radius:18px!important;background:linear-gradient(120deg,#26764c,#4b9e68)!important;color:#fff!important;box-shadow:0 9px 20px rgba(38,118,76,.2)!important}',
        'body.yd-native-app #page-home>.hero .trust button{background:#fff!important;border:1px solid #deebe0!important;color:#315d40!important;border-radius:15px!important}',
        'body.yd-native-app #page-home>.section{margin:10px 0!important}',
        'body.yd-native-app #page-home .head{margin-bottom:8px!important}',
        'body.yd-native-app #page-home .head h2{font-size:22px!important;color:#1c4b31!important}',
        'body.yd-native-app #page-home .acc{margin:7px 0!important;border:1px solid #e2ece4!important;border-radius:18px!important;background:#fff!important;box-shadow:0 5px 16px rgba(30,80,48,.045)!important}',
        'body.yd-native-app #page-home .acc-head{min-height:64px!important;padding:11px 13px!important}',
        'body.yd-native-app #page-account{min-height:calc(100dvh - 90px)!important}',
        'body.yd-native-app #page-account>.section{min-height:calc(100dvh - 90px)!important;padding:4px 0 16px!important;margin:0!important}',
        'body.yd-native-app #page-account #accountHeading{min-height:calc(100dvh - 160px)!important;margin:0 0 12px!important;padding:clamp(24px,7vw,40px)!important;border-radius:30px!important;border:1px solid #d7e9da!important;background:radial-gradient(circle at 92% 8%,rgba(192,230,151,.38),transparent 32%),linear-gradient(145deg,#fff,#eff9f1 62%,#e3f3e7)!important;color:#183d29!important;box-shadow:0 14px 34px rgba(29,91,55,.10)!important}',
        'body.yd-native-app #page-account #accountHeading h2{color:#183d29!important;font-size:clamp(32px,8vw,44px)!important}',
        'body.yd-native-app #page-account #accountHeading #welcome{color:#607767!important}',
        'body.yd-native-app #page-account .account-action{min-height:58px!important;background:#fff!important;border:1px solid #deebe0!important;color:#24543a!important;box-shadow:0 5px 14px rgba(30,80,48,.05)!important;backdrop-filter:none!important}',
        'body.yd-native-app #page-account .account-action .aa-ic{color:#388453!important}',
        'body.yd-native-app #page-account .account-action.logout-action{background:#fff7f5!important;color:#a94f46!important;border-color:#f0d9d5!important}',
        '#ydAndroidDownload,#ydInstallOverlay,#installModal,#installPrompt,#installBanner,.install-banner,.install-prompt,[data-install-prompt]{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important}',
        '@media(max-width:380px){body.yd-native-app .topbar{grid-template-columns:42px minmax(0,1fr) auto!important;gap:5px!important;padding:7px 8px!important}body.yd-native-app .avatar-btn{width:40px!important;height:40px!important}body.yd-native-app .addrbtn{padding:8px!important;font-size:11px!important}body.yd-native-app .points-pill{padding:6px 8px!important}body.yd-native-app #page-home>.hero{padding:17px!important;border-radius:23px!important}}',
        'body.yd-native-app,body.yd-native-app button,body.yd-native-app input,body.yd-native-app select,body.yd-native-app textarea{font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important;letter-spacing:-.012em!important;-webkit-font-smoothing:antialiased!important}',
        'body.yd-native-app footer{margin:12px 0 0!important;padding:16px 14px calc(18px + env(safe-area-inset-bottom))!important;min-height:0!important;gap:10px!important;border-radius:20px 20px 0 0!important;line-height:1.45!important}',
        'body.yd-native-app footer>div{margin:0!important;padding:0!important}',
        'body.yd-native-app .wrap{padding-bottom:calc(20px + env(safe-area-inset-bottom))!important}',
        'body.yd-native-app #page-account{min-height:0!important}',
        'body.yd-native-app #page-account>.section{min-height:0!important;padding-bottom:12px!important}',
        'body.yd-native-app #page-account #accountHeading{min-height:0!important;padding:22px!important;gap:16px!important}',
        'body.yd-native-app .avatar-btn{display:grid!important;place-items:center!important;overflow:hidden!important;border-radius:50%!important;background:#fff!important}',
        'body.yd-native-app .avatar-btn .ic,body.yd-native-app .avatar-btn svg{width:22px!important;height:22px!important;color:#28784d!important}',
        'body.yd-native-app #bnav [data-nav="account"] .ic{width:21px!important;height:21px!important;stroke-width:1.8!important}',
        'body.yd-native-app .legacy-account-menu,body.yd-native-app .old-account-menu,body.yd-native-app [id*="legacyAccount"],body.yd-native-app [data-legacy-account]{display:none!important}',

        'body.yd-native-app footer{margin:4px 0 0!important;padding:8px 10px calc(8px + env(safe-area-inset-bottom))!important;min-height:0!important;gap:5px!important;line-height:1.25!important;border-radius:14px 14px 0 0!important}',
        'body.yd-native-app footer *{margin-top:2px!important;margin-bottom:2px!important;line-height:1.25!important}',
        'body.yd-native-app .wrap{padding-bottom:calc(6px + env(safe-area-inset-bottom))!important}',
        'body.yd-native-app #page-home>.hero{width:calc(100% - 6px)!important;max-width:760px!important;margin-left:auto!important;margin-right:auto!important;box-sizing:border-box!important;justify-items:center!important;text-align:center!important}',
        'body.yd-native-app #page-home>.hero h1,body.yd-native-app #page-home>.hero p{width:100%!important;text-align:center!important;margin-left:auto!important;margin-right:auto!important}',
        'body.yd-native-app #page-home>.hero .eyebrow{justify-self:center!important}',
        'body.yd-native-app #page-home>.hero .stats,body.yd-native-app #page-home>.hero .cta,body.yd-native-app #page-home>.hero .trust{width:100%!important}',
        'body.yd-native-app #page-home>.hero .art{justify-self:center!important}',
        'body.yd-native-app #page-account #accountHeading{display:none!important}',
        'body.yd-native-app #page-account #clientPanel{display:block!important;visibility:visible!important;opacity:1!important}',
        'body.yd-native-app button,body.yd-native-app [role="button"],body.yd-native-app .btn,body.yd-native-app .account-action{box-sizing:border-box!important;height:auto!important;min-height:44px!important;max-height:none!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.22!important;padding-top:max(10px,.55em)!important;padding-bottom:max(10px,.55em)!important}',
        'body.yd-native-app button *,body.yd-native-app [role="button"] *,body.yd-native-app .btn *,body.yd-native-app .account-action *{box-sizing:border-box!important;white-space:inherit!important;overflow-wrap:anywhere!important;max-width:100%!important}',
        'body.yd-native-app button,body.yd-native-app [role="button"],body.yd-native-app .btn{overflow-wrap:anywhere!important;word-break:normal!important}',
        'body.yd-native-app .card,body.yd-native-app .acc,body.yd-native-app .service-card,body.yd-native-app .service-item,body.yd-native-app .plan-card,body.yd-native-app .subscription-card,body.yd-native-app .tariff-card{position:relative!important;overflow:hidden!important;border:1px solid #dcebe0!important;border-radius:22px!important;background:linear-gradient(145deg,#fff 0%,#f7fbf7 58%,#edf7ef 100%)!important;box-shadow:0 8px 24px rgba(32,93,57,.075)!important;transition:transform .18s ease,box-shadow .18s ease!important}',
        'body.yd-native-app .service-card:nth-child(4n+1),body.yd-native-app .service-item:nth-child(4n+1),body.yd-native-app .plan-card:nth-child(4n+1){background:radial-gradient(circle at 100% 0%,rgba(255,209,117,.3),transparent 42%),linear-gradient(145deg,#fffdf7,#fff6e6)!important;border-color:#f0e2c4!important}',
        'body.yd-native-app .service-card:nth-child(4n+2),body.yd-native-app .service-item:nth-child(4n+2),body.yd-native-app .plan-card:nth-child(4n+2){background:radial-gradient(circle at 100% 0%,rgba(143,205,255,.28),transparent 42%),linear-gradient(145deg,#f9fcff,#eaf5ff)!important;border-color:#d6e8f7!important}',
        'body.yd-native-app .service-card:nth-child(4n+3),body.yd-native-app .service-item:nth-child(4n+3),body.yd-native-app .plan-card:nth-child(4n+3){background:radial-gradient(circle at 100% 0%,rgba(217,173,255,.25),transparent 42%),linear-gradient(145deg,#fffbff,#f5edff)!important;border-color:#e8d9f4!important}',
        'body.yd-native-app .service-card:nth-child(4n),body.yd-native-app .service-item:nth-child(4n),body.yd-native-app .plan-card:nth-child(4n){background:radial-gradient(circle at 100% 0%,rgba(116,220,192,.27),transparent 42%),linear-gradient(145deg,#f8fffc,#e8f8f2)!important;border-color:#d2eae0!important}',
        'body.yd-native-app button,body.yd-native-app [role="button"],body.yd-native-app .btn,body.yd-native-app .account-action{border-radius:15px!important;font-weight:750!important;letter-spacing:-.02em!important;transition:transform .16s ease,filter .16s ease,box-shadow .16s ease!important}',
        'body.yd-native-app button:active,body.yd-native-app [role="button"]:active,body.yd-native-app .btn:active{transform:scale(.975)!important;filter:saturate(1.12)!important}',
        'body.yd-native-app .service-card .ic,body.yd-native-app .service-item .ic,body.yd-native-app .plan-card .ic,body.yd-native-app .subscription-card .ic,body.yd-native-app .tariff-card .ic{display:inline-grid!important;place-items:center!important;width:44px!important;height:44px!important;padding:10px!important;border-radius:15px!important;background:linear-gradient(145deg,#e4f5e8,#cfead6)!important;color:#26764e!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 4px 12px rgba(39,118,76,.1)!important}',
        'body.yd-native-app h2,body.yd-native-app h3{letter-spacing:-.04em!important}',
        'body.yd-native-app .section{scroll-margin-top:90px!important}',
        'body.yd-native-app .plans,body.yd-native-app .subscription-hub,body.yd-native-app .ms-card,body.yd-native-app .services .grid,body.yd-native-app .service-tabs{border-radius:22px!important}',
        'body.yd-native-app .plans>.card,body.yd-native-app .subscription-hub>.card,body.yd-native-app .ms-card,body.yd-native-app .services .grid>.card{position:relative!important;overflow:hidden!important;border:1px solid #dcebe0!important;border-radius:22px!important;background:linear-gradient(145deg,#fff,#eff8f1)!important;box-shadow:0 9px 24px rgba(32,93,57,.08)!important}',
        'body.yd-native-app .plans>.card:nth-child(3n+1),body.yd-native-app .subscription-hub>.card:nth-child(3n+1){background:radial-gradient(circle at 100% 0%,rgba(255,208,112,.38),transparent 40%),linear-gradient(145deg,#fffdf7,#fff3dc)!important;border-color:#efdfbd!important}',
        'body.yd-native-app .plans>.card:nth-child(3n+2),body.yd-native-app .subscription-hub>.card:nth-child(3n+2){background:radial-gradient(circle at 100% 0%,rgba(145,203,255,.34),transparent 40%),linear-gradient(145deg,#fbfdff,#eaf4ff)!important;border-color:#d6e7f7!important}',
        'body.yd-native-app .plans>.card:nth-child(3n),body.yd-native-app .subscription-hub>.card:nth-child(3n){background:radial-gradient(circle at 100% 0%,rgba(204,166,255,.32),transparent 40%),linear-gradient(145deg,#fffaff,#f3ebff)!important;border-color:#e5d8f3!important}',
        'body.yd-native-app .btn.primary,body.yd-native-app button.primary{background:linear-gradient(125deg,#24784f,#49a36d)!important;color:#fff!important;border:1px solid #287b52!important;box-shadow:0 7px 17px rgba(36,120,79,.2)!important}',
        'body.yd-native-app .btn.goldbtn,body.yd-native-app button.goldbtn{background:linear-gradient(125deg,#f6d47b,#eeb84e)!important;color:#53380d!important;border:1px solid #e8c46b!important;box-shadow:0 6px 15px rgba(192,143,45,.16)!important}',
        'body.yd-native-app .btn.skybtn,body.yd-native-app button.skybtn{background:linear-gradient(125deg,#e5f3ff,#cfe7ff)!important;color:#235477!important;border:1px solid #c5dff5!important}',
        'body.yd-native-app .btn.platbtn,body.yd-native-app button.platbtn{background:linear-gradient(125deg,#eeeaff,#dcd5ff)!important;color:#51427c!important;border:1px solid #d8d0f1!important}',
        'body.yd-native-app .btn.linebtn,body.yd-native-app button.linebtn,body.yd-native-app .btn.soft{background:#fff!important;color:#286b48!important;border:1px solid #d7e9dc!important;box-shadow:0 3px 10px rgba(35,90,55,.05)!important}',
        'body.yd-native-app .iconbtn{display:inline-grid!important;place-items:center!important;width:44px!important;height:44px!important;min-width:44px!important;padding:10px!important;border-radius:15px!important;background:linear-gradient(145deg,#eaf7ed,#d7efdd)!important;border:1px solid #d1e8d6!important;color:#28784d!important;box-shadow:0 4px 12px rgba(39,118,76,.09)!important}',
        'body.yd-native-app .iconbtn svg,body.yd-native-app .btn svg,body.yd-native-app button svg{width:20px!important;height:20px!important;stroke-width:1.9!important}',

        // Final Android WebView overrides: remove the avatar status dot and force
        // consistent circular check controls, including dynamically rendered add-ons.
        'body.yd-native-app .avatar-btn #avatarDot,body.yd-native-app .avatar-btn>.dot,body.yd-native-app .avatar-btn i.dot{display:none!important;visibility:hidden!important;opacity:0!important;width:0!important;height:0!important;margin:0!important;padding:0!important;border:0!important}',
        'body.yd-native-app .avatar-btn{width:48px!important;height:48px!important;min-width:48px!important;max-width:48px!important;min-height:48px!important;max-height:48px!important;flex:0 0 48px!important;border-radius:50%!important;overflow:hidden!important;clip-path:circle(50%)!important}',
        'body.yd-native-app .avatar-btn #headerAvatar{width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;display:grid!important;place-items:center!important;border-radius:50%!important;overflow:hidden!important}',
        'body.yd-native-app #page-booking input[type=checkbox],body.yd-native-app .checkline input[type=checkbox],body.yd-native-app label:has(>input[type=checkbox]) input[type=checkbox]{appearance:none!important;-webkit-appearance:none!important;box-sizing:border-box!important;display:inline-grid!important;place-items:center!important;width:22px!important;height:22px!important;min-width:22px!important;max-width:22px!important;min-height:22px!important;max-height:22px!important;flex:0 0 22px!important;margin:0 10px 0 0!important;padding:0!important;border:2px solid #a9cbb2!important;border-radius:50%!important;background:#fff!important;background-image:none!important;box-shadow:none!important;outline:0!important;vertical-align:middle!important}',
        'body.yd-native-app #page-booking input[type=checkbox]:checked,body.yd-native-app .checkline input[type=checkbox]:checked,body.yd-native-app label:has(>input[type=checkbox]) input[type=checkbox]:checked{border-color:#28794e!important;background:#28794e!important;box-shadow:inset 0 0 0 5px #fff!important}',
        'body.yd-native-app #page-booking label:has(input[type=checkbox]),body.yd-native-app #page-booking .checkline{display:flex!important;align-items:center!important;gap:10px!important;min-height:52px!important;padding:12px 14px!important;border:1px solid #dce9df!important;border-radius:16px!important;background:#fff!important;color:#244b36!important;box-shadow:0 3px 10px rgba(30,80,48,.04)!important}',
        'body.yd-native-app #page-booking label:has(input[type=checkbox]:checked),body.yd-native-app #page-booking .checkline:has(input[type=checkbox]:checked){background:#f1faf3!important;border-color:#bcdcc4!important;color:#244b36!important}',
        'body.yd-native-app #page-booking label:has(input[type=checkbox]) span,body.yd-native-app #page-booking label:has(input[type=checkbox]) b{color:inherit!important}',
        'body.yd-native-app #page-booking label:has(input[type=checkbox]) *{text-shadow:none!important}',
        'body.yd-native-app #page-booking label:has(input[type=checkbox]){background-color:#fff!important}',
        'body.yd-native-app #page-booking label:has(input[type=checkbox]:checked){background-color:#f1faf3!important}',
        'body.yd-native-app .avatar-btn{position:relative!important;width:52px!important;height:52px!important;min-width:52px!important;max-width:52px!important;flex:0 0 52px!important;padding:3px!important;border:1px solid rgba(255,255,255,.9)!important;border-radius:50%!important;background:linear-gradient(145deg,#d9f6a0 0%,#8bcf9b 42%,#247653 100%)!important;box-shadow:0 5px 16px rgba(30,111,70,.24),inset 0 1px 3px rgba(255,255,255,.9)!important}',
        'body.yd-native-app .avatar-btn #headerAvatar{width:100%!important;height:100%!important;display:grid!important;place-items:center!important;border:2px solid rgba(255,255,255,.88)!important;border-radius:50%!important;background:linear-gradient(145deg,#f5ffd9,#b9ed9c 55%,#76c88c)!important;color:#14543a!important;font-size:23px!important;font-weight:950!important;letter-spacing:-.06em!important;text-shadow:0 1px 0 rgba(255,255,255,.55)!important;box-shadow:inset 0 2px 5px rgba(255,255,255,.75),0 2px 7px rgba(20,75,47,.15)!important}',
         'body.yd-native-app .avatar-btn{position:relative!important;width:36px!important;height:36px!important;min-width:36px!important;max-width:36px!important;min-height:36px!important;max-height:36px!important;flex:0 0 36px!important;padding:0!important;margin-top:3px!important;aspect-ratio:1/1!important;border-radius:50%!important;clip-path:circle(50%)!important;overflow:hidden!important}',
         'body.yd-native-app .avatar-btn:after{display:none!important;content:none!important}',
         'body.yd-native-app .avatar-btn #headerAvatar{width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;border-radius:50%!important;transform:translateY(1px)!important}',
        'body.yd-native-app #page-account .accountAuthInline{display:none!important;visibility:hidden!important;pointer-events:none!important}',
        'body.yd-native-app.yd-native-auth-locked #page-account .accountAuthInline{display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important}',
        'body.yd-native-app.yd-native-auth-locked #page-account #accountHeading,body.yd-native-app.yd-native-auth-locked #page-account #clientPanel{display:none!important;visibility:hidden!important;pointer-events:none!important}',
        'body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) #page-account .accountAuthInline{display:none!important;visibility:hidden!important;pointer-events:none!important}',
        'body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) #page-account #accountHeading{display:flex!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important}',
        'body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) #page-account #clientPanel{display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important}',
        'body.yd-native-app.yd-native-auth-locked #bnav,body.yd-native-app.yd-native-auth-locked nav#bnav,body.yd-native-app.yd-native-account-page #bnav,body.yd-native-app.yd-native-account-page nav#bnav{display:none!important;visibility:hidden!important;pointer-events:none!important}',
        'body.yd-native-app #page-account .section{padding-top:12px!important}',
        'body.yd-native-auth-locked .topbar,body.yd-native-auth-locked .subhead-bar,body.yd-native-auth-locked .bottom-nav,body.yd-native-auth-locked .bnav,body.yd-native-auth-locked #page-home,body.yd-native-auth-locked #page-services,body.yd-native-auth-locked #page-booking{display:none!important}',
        'body.yd-native-auth-locked #page-account .section>*:not(#accountAuthInline){display:none!important}',
        'body.yd-native-auth-locked #page-account #accountAuthInline{display:block!important;visibility:visible!important;opacity:1!important;margin:18px auto!important}',
        'body.yd-native-app.yd-native-account-page .topbar,body.yd-native-app.yd-native-account-page .subhead-bar,body.yd-native-app.yd-native-account-page .bottom-nav,body.yd-native-app.yd-native-account-page .bnav{display:none!important}',
        'body.yd-native-app .topbar{margin-top:10px!important;margin-bottom:0!important}',
        'body.yd-native-app .subhead-bar{margin-top:0!important;margin-bottom:0!important;padding-top:0!important;padding-bottom:0!important;line-height:0!important}',
        'body.yd-native-app .subhead{margin-top:0!important;margin-bottom:0!important;transform:none!important}',
        'body.yd-native-app .topbar+.subhead-bar{margin-top:0!important;padding-top:0!important}',
        'body.yd-native-app .subhead-bar .subhead{margin-top:0!important}',
        // v1.7.127 account fix: keep a single client account panel and restore working bottom navigation after login.
        'body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) #page-account #accountHeading{display:none!important;visibility:hidden!important;pointer-events:none!important;height:0!important;margin:0!important;padding:0!important;overflow:hidden!important}',
        'body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) #page-account #clientPanel{display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;margin-top:0!important}',
        'body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) #bnav,body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) nav#bnav{display:grid!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;height:auto!important;min-height:82px!important;z-index:9999!important}',
        'body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) #page-account>.section{padding-bottom:calc(104px + env(safe-area-inset-bottom))!important}',
        'body.yd-native-app.yd-native-account-page:not(.yd-native-auth-locked) #bnav>button{pointer-events:auto!important;visibility:visible!important}',
        'body.yd-native-app.yd-native-auth-locked #bnav,body.yd-native-app.yd-native-auth-locked nav#bnav{display:none!important;visibility:hidden!important;pointer-events:none!important}',
      ].join('');
      if(style.textContent!==css+extraCss) style.textContent=css+extraCss;
      function setupNativeAuthGate(){
        if(window.__ydNativeAuthGateInstalled===true)return true;
        if(typeof window.page!=='function'||typeof window.logout!=='function'||!document.getElementById('accountAuthInline'))return false;
        window.__ydNativeAuthGateInstalled=true;
        var originalPage=window.page;
        window.page=function(name){
          var result=originalPage.apply(this,arguments);
          var accountView=String(name||'').toLowerCase()==='account';
          document.body.classList.toggle('yd-native-account-page',accountView);
          return result;
        };
        var originalAfterAuth=window.afterAuth;
        if(typeof originalAfterAuth==='function'){
          window.afterAuth=function(){
            var result=originalAfterAuth.apply(this,arguments);
            document.body.classList.remove('yd-native-auth-locked');
            return result;
          };
        }
        var originalLogout=window.logout;
        window.logout=function(){
          document.body.classList.add('yd-native-auth-locked');
          var result=originalLogout.apply(this,arguments);
          window.page('account');
          return result;
        };
        // Preserve the saved login. Only first-time or explicitly logged-out
        // users should see the inline authentication screen.
        var currentSession = null;
        var masterSession = null;
        try {
          currentSession = (typeof session !== 'undefined' && session) || window.session || null;
          masterSession = (typeof MS !== 'undefined' && MS.session) || window.MS?.session || null;
        } catch (e) {}
        if (currentSession && currentSession.role === 'master') masterSession = currentSession;
        if (masterSession && typeof window.openMasterApp === 'function') {
          document.body.classList.remove('yd-native-auth-locked');
          window.openMasterApp(masterSession === currentSession ? currentSession : undefined);
        } else if (currentSession && currentSession.phone) {
          document.body.classList.remove('yd-native-auth-locked');
          if (typeof window.renderChrome === 'function') window.renderChrome();
          window.page('home');
        } else {
          document.body.classList.add('yd-native-auth-locked');
          window.page('account');
        }
        var originalMsLogout = window.msLogout;
        if (typeof originalMsLogout === 'function' && !originalMsLogout.__ydNativeWrapped) {
          var wrappedMsLogout = function() {
            var result = originalMsLogout.apply(this, arguments);
            var active = null;
            try { active = (typeof session !== 'undefined' && session) || window.session || null; } catch (e) {}
            if (!active || !active.phone) {
              document.body.classList.add('yd-native-auth-locked');
              window.page('account');
            }
            return result;
          };
          wrappedMsLogout.__ydNativeWrapped = true;
          window.msLogout = wrappedMsLogout;
        }
        return true;
      }
      function hideNativeOnly(){
        try {
          var accountPage=document.getElementById('page-account');
          if(accountPage && !accountPage.classList.contains('hidden')) document.body.classList.add('yd-native-account-page');
          else document.body.classList.remove('yd-native-account-page');
        } catch(e) {}

        // Android-only: remove the green workshop welcome/empty-orders greeting.
        // The website remains untouched; match the exact wording in the rendered workshop UI.
        try {
          var candidates = Array.prototype.slice.call(document.querySelectorAll('#msApp *')).filter(function(el){
            if(!el.children.length) return false;
            var t=(el.innerText||el.textContent||'').replace(/\\s+/g,' ').trim().toLowerCase();
            return t.indexOf('здесь будут заказы')>=0 || t.indexOf('здесь будут ваши заказы')>=0;
          });
          candidates.sort(function(a,b){return (a.innerText||'').length-(b.innerText||'').length;});
          if(candidates.length){
            var target=candidates[0];
            for(var level=0;level<5&&target&&target!==document.getElementById('msApp');level++,target=target.parentElement){
              if(!target)break;
              var bg='';
              try{bg=getComputedStyle(target).backgroundColor+' '+getComputedStyle(target).backgroundImage;}catch(e){}
              if(/(rgb\\(\\s*\\d{1,3}\\s*,\\s*(1[0-9]{2}|[2-9]\\d{2})\\s*,\\s*\\d{1,3}|linear-gradient|radial-gradient)/i.test(bg)){
                target.style.setProperty('display','none','important');
                target.setAttribute('aria-hidden','true');
                break;
              }
            }
          }
        } catch(e) {}
        ['ydAndroidDownload','ydInstallOverlay','installModal','installPrompt','installBanner'].forEach(function(id){
          var n=document.getElementById(id);if(n){n.style.setProperty('display','none','important');n.setAttribute('aria-hidden','true');}
        });
        document.querySelectorAll('[onclick*="installApp"],[data-install-prompt],.install-banner,.install-prompt').forEach(function(n){
          n.style.setProperty('display','none','important');n.setAttribute('aria-hidden','true');
        });
        document.querySelectorAll('button,a,[role="button"],.acc').forEach(function(n){
          var t=(n.innerText||n.textContent||'').replace(/\\s+/g,' ').trim().toLowerCase();
          if(t==='оформление'||t.indexOf('установить приложение')>=0||t.indexOf('скачать приложение')>=0){
            var target=t==='оформление'?(n.closest('.acc')||n):n;
            target.style.setProperty('display','none','important');target.setAttribute('aria-hidden','true');
          }
        });
        var modal=document.getElementById('installModal');if(modal){modal.style.setProperty('display','none','important');modal.setAttribute('aria-hidden','true');}
        // Preserve the real client panel; legacy labels must not hide its ancestor.
      }
      hideNativeOnly();
      setupNativeAuthGate();
      if(!window.__ydNativeAuthGateInstalled){var authAttempts=0;var authTimer=setInterval(function(){authAttempts++;if(setupNativeAuthGate()||authAttempts>80)clearInterval(authTimer);},250);}
      if(window.__ydNativeObserver!==true){
        window.__ydNativeObserver=true;
        new MutationObserver(hideNativeOnly).observe(document.documentElement,{childList:true,subtree:true});
      }
      Array.prototype.forEach.call(document.querySelectorAll('button,a,[role="button"]'),function(el){
        var label=(el.innerText||el.textContent||'').replace(/\\s+/g,' ').trim().toLowerCase();
        if(label==='оформление'){el.style.setProperty('display','none','important');el.setAttribute('aria-hidden','true');}
      });
      ['ydAndroidDownload','ydInstallOverlay'].forEach(function(id){
        var node=document.getElementById(id);
        if(node){node.style.setProperty('display','none','important');node.style.setProperty('visibility','hidden','important');node.setAttribute('aria-hidden','true');}
      });
      return true;
    } catch(e) { return false; }
  }
  if(!install()){
    document.addEventListener('DOMContentLoaded',install,{once:true});
    var attempts=0, timer=setInterval(function(){attempts++;if(install()||attempts>40)clearInterval(timer);},100);
  }
  if(document.documentElement){
    new MutationObserver(function(){install();}).observe(document.documentElement,{childList:true,subtree:true});
  } else {
    document.addEventListener('DOMContentLoaded',function(){
      install();
      new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true});
    },{once:true});
  }
})();
true;
`;

export default function App() {
  const web = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const pushBusy = useRef(false);

  const pushToken = useRef<string | null>(null);

  const handleBack = useCallback(() => {
    if (web.current) {
      web.current.goBack();
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [handleBack]);

  // Notification permission is requested once, independently of WebView rendering.
  // A denial is a normal result and must never hold the app startup.
  const notificationPermission = useRef<Promise<boolean> | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let active = true;
    notificationPermission.current = (async () => {
      try {
        const current = await Notifications.getPermissionsAsync();
        if (current.granted) {
          await Notifications.setNotificationChannelAsync('yd_default', {
            name: 'Уведомления Ясный Дом',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 150, 250],
            lightColor: '#1B6A50'
          });
          return true;
        }
        // Do not repeatedly show a system dialog after the user has denied it.
        if (!current.canAskAgain) return false;
        await new Promise(resolve => setTimeout(resolve, 900));
        if (!active) return false;
        const requested = await Notifications.requestPermissionsAsync();
        if (!requested.granted) return false;
        await Notifications.setNotificationChannelAsync('yd_default', {
          name: 'Уведомления Ясный Дом',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 150, 250],
          lightColor: '#1B6A50'
        });
        return true;
      } catch {
        return false;
      }
    })();
    return () => { active = false; };
  }, []);

  const registerFcm = useCallback(async (identity: { phone: string; role: string; credential_hash: string }) => {
    if (Platform.OS !== 'android' || pushBusy.current) return;
    pushBusy.current = true;
    try {
      const allowed = notificationPermission.current
        ? await notificationPermission.current
        : (await Notifications.getPermissionsAsync()).granted;
      if (!allowed) return;
      await Notifications.setNotificationChannelAsync('yd_default', { name: 'Уведомления Ясный Дом', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250], lightColor: '#1B6A50' });
      const tokenResult = await Notifications.getDevicePushTokenAsync();
      const token = String(tokenResult.data || '');
      const registrationKey = [token, identity.phone, identity.role, identity.credential_hash].join('|');
      // A device can switch between client and master accounts. Re-register the same FCM token for each identity.
      if (!token || registrationKey === pushToken.current) return;
      const response = await fetch('https://svmwjpotccphbjhjesma.supabase.co/functions/v1/yd-push', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register_fcm', ...identity, fcm_token: token, user_agent: 'Ясный Дом Android APK' })
      });
      const result = await response.json();
      if (response.ok && result.ok) pushToken.current = registrationKey;
    } catch (e) { /* Push registration must never interrupt app startup or WebView use. */ }
    finally { pushBusy.current = false; }
  }, []);

  const handleWebMessage = useCallback((event: any) => {
    try {
      const message = JSON.parse(String(event.nativeEvent.data || '{}'));
      if (message?.type === 'YD_FCM_IDENTITY' && message.identity?.phone && message.identity?.credential_hash) {
        void registerFcm(message.identity);
      }
    } catch { /* Ignore unrelated WebView messages. */ }
  }, [registerFcm]);

  // Prevent an endless native splash when the remote site stalls or returns an HTTP error.
  useEffect(() => {
    if (!loading) return;
    const timeout = setTimeout(() => {
      setLoading(false);
      setFailed(true);
    }, 45000);
    return () => clearTimeout(timeout);
  }, [loading]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const received = Notifications.addNotificationReceivedListener(() => {});
    const response = Notifications.addNotificationResponseReceivedListener((event) => {
      const url = event.notification.request.content.data?.url;
      if (typeof url === 'string' && (url.startsWith('/') || url.startsWith('https://yasny-dom.onrender.com/'))) {
        const target = url.startsWith('/') ? 'https://yasny-dom.onrender.com' + url : url;
        web.current?.injectJavaScript('location.href=' + JSON.stringify(target) + ';true;');
      }
    });
    return () => { received.remove(); response.remove(); };
  }, []);

  const openExternal = useCallback((url: string) => {
    Linking.openURL(url).catch(() => {});
  }, []);

  const allowNavigation = useCallback((request: { url: string }) => {
    const url = request.url || '';
    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) return true;
    try {
      const parsed = new URL(url);
      if (parsed.hostname === SITE_HOST || parsed.hostname.endsWith('.onrender.com')) return true;
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'tel:' || parsed.protocol === 'mailto:') {
        openExternal(url);
        return false;
      }
      openExternal(url);
      return false;
    } catch {
      return false;
    }
  }, [openExternal]);

  return (
    <View style={styles.root}>
      <WebView
        ref={web}
        source={{ uri: SITE_URL }}
        userAgent={'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 YasnyDomAndroidApp/1.7.106'}
        style={styles.web}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        allowsBackForwardNavigationGestures
        pullToRefreshEnabled={Platform.OS === 'android'}
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={allowNavigation}
        onOpenWindow={({ nativeEvent }) => openExternal(nativeEvent.targetUrl)}
        injectedJavaScriptBeforeContentLoaded={HIDE_NATIVE_DOWNLOAD + ACTIVATE_APK_ASSETS + PUSH_IDENTITY_BRIDGE}
        onMessage={handleWebMessage}
        onLoadStart={() => { setLoading(true); setFailed(false); }}
        onLoadEnd={() => { setLoading(false); web.current?.injectJavaScript(HIDE_NATIVE_DOWNLOAD + ACTIVATE_APK_ASSETS + PUSH_IDENTITY_BRIDGE); }}
        onError={() => { setLoading(false); setFailed(true); }}
        onHttpError={({ nativeEvent }) => {
          if (nativeEvent.isForMainFrame !== false && nativeEvent.statusCode >= 400) {
            setLoading(false);
            setFailed(true);
          }
        }}
        javaScriptCanOpenWindowsAutomatically
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        cacheEnabled
      />
      {failed && !loading && (
        <View style={styles.error}>
          <Text style={styles.errorTitle}>Не удалось загрузить сайт</Text>
          <Text style={styles.errorText}>Проверьте интернет-соединение и попробуйте ещё раз.</Text>
          <Text onPress={() => web.current?.reload()} style={styles.retry}>Повторить загрузку</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F8F5' },
  web: { flex: 1, backgroundColor: '#F5F8F5' },
  error: { ...StyleSheet.absoluteFillObject, backgroundColor: '#F5F8F5', alignItems: 'center', justifyContent: 'center', padding: 28 },
  errorTitle: { color: '#173D32', fontSize: 21, fontWeight: '900', textAlign: 'center' },
  errorText: { color: '#64756E', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  retry: { color: '#176B52', fontSize: 15, fontWeight: '800', marginTop: 22, padding: 12 }
});
