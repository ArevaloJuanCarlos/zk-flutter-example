import WiraModule from './NativeWiraModule';

export async function initialize(env: string): Promise<any> {
  return JSON.parse(await WiraModule.initialize(env));
}

export async function downloadCircuits(circuitsToDownload: string): Promise<any> {
  return JSON.parse(await WiraModule.downloadCircuits(circuitsToDownload));
}

export async function addIdentity(): Promise<any> {
  return JSON.parse(await WiraModule.addIdentity());
}

export async function authenticate(
  message: string,
  userDid: string,
  userPk: string
): Promise<any> {
  return JSON.parse(await WiraModule.authenticate(message, userDid, userPk));
}

export async function claimCredential(
  offerMessage: string,
  userDid: string,
  userPk: string
): Promise<any> {
  return JSON.parse(await WiraModule.claimCredential(offerMessage, userDid, userPk));
}