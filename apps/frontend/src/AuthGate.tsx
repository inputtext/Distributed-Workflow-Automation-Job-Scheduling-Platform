import {ClerkProvider,SignedIn,SignedOut,SignIn,UserButton} from '@clerk/clerk-react';
import Workspace from './Workspace';
const key=import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
export default function AuthGate(){if(!key)return <main style={{padding:40}}><h1>Configure Clerk</h1><p>Copy .env.example to .env.local and restart Vite.</p><a href="/">Return home</a></main>;return <ClerkProvider publishableKey={key}><SignedOut><div style={{minHeight:'100vh',display:'grid',placeItems:'center'}}><SignIn routing="hash" fallbackRedirectUrl="/app/overview"/></div></SignedOut><SignedIn><div style={{position:'fixed',right:18,bottom:18,zIndex:100}}><UserButton/></div><Workspace/></SignedIn></ClerkProvider>}
