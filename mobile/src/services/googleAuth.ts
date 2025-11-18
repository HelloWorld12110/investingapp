import * as WebBrowser from 'expo-web-browser';
import { AuthRequest, ResponseType, makeRedirectUri } from 'expo-auth-session';
import { GOOGLE_CLIENT_ID } from '../config/env'

WebBrowser.maybeCompleteAuthSession();

const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
};

export type GoogleAuthResult = {
  idToken: string;
};

export async function signInWithGoogle(clientId?: string): Promise<GoogleAuthResult> {
  const redirectUri = makeRedirectUri();
  const request = new AuthRequest({
    clientId: clientId || GOOGLE_CLIENT_ID,
    redirectUri,
    scopes: ['openid', 'email', 'profile'],
    responseType: ResponseType.IdToken,
    extraParams: { nonce: String(Date.now()) },
  });
  const result = await request.promptAsync(discovery);

  if (result.type !== 'success' || !result.params?.id_token) {
    throw new Error('Google sign-in failed');
  }
  return { idToken: result.params.id_token as string };
}


