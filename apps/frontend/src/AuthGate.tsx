import {useAuth,UserButton} from '@clerk/react';
import {Navigate} from 'react-router-dom';
import Workspace from './Workspace';
export default function AuthGate(){
  const {isLoaded,isSignedIn,userId}=useAuth();
  if(!isLoaded)return <p role="status">Loading session…</p>;
  if(!isSignedIn)return <Navigate to="/login" replace/>;
  return <><div style={{position:'fixed',right:18,bottom:18,zIndex:100}}><UserButton/></div><Workspace key={userId}/></>;
}
