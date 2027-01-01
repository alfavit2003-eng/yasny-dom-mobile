import { useEffect, useRef, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Animated, StyleSheet, Text, View } from 'react-native';
import { readSession } from '../src/session';
export default function Layout() {
 const [ready,setReady]=useState(false);const router=useRouter();const segments=useSegments();const opacity=useRef(new Animated.Value(.35)).current;
 useEffect(()=>{Animated.loop(Animated.sequence([Animated.timing(opacity,{toValue:1,duration:850,useNativeDriver:true}),Animated.timing(opacity,{toValue:.35,duration:850,useNativeDriver:true})])).start();readSession().finally(()=>setReady(true));},[]);
 useEffect(()=>{if(!ready)return;let alive=true;readSession().then(value=>{if(!alive)return;const inAuth=segments.length===0||segments[0]==='index';if(!value&&!inAuth)router.replace('/');else if(value&&inAuth)router.replace({pathname:'/home',params:value});});return()=>{alive=false};},[ready,segments]);
 if(!ready)return <View style={s.splash}><Animated.View style={[s.mark,{opacity}]}><Text style={s.markText}>ЯД</Text></Animated.View><Text style={s.brand}>Ясный Дом</Text><Text style={s.caption}>Создаём уют вместе</Text><ActivityIndicator color="#D7FF72" style={{marginTop:28}}/></View>;
 return <><StatusBar style="dark"/><Stack screenOptions={{headerShown:false,animation:'fade'}}/></>;
}
const s=StyleSheet.create({splash:{flex:1,backgroundColor:'#142B2A',alignItems:'center',justifyContent:'center'},mark:{width:108,height:108,borderRadius:34,backgroundColor:'#D7FF72',alignItems:'center',justifyContent:'center'},markText:{fontSize:35,fontWeight:'900',color:'#142B2A',letterSpacing:-2},brand:{fontSize:30,fontWeight:'900',color:'#fff',marginTop:24},caption:{fontSize:14,color:'#C3D0C8',marginTop:8,letterSpacing:1}});
