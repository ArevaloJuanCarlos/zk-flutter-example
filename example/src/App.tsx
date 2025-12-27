import { useState } from 'react';
import { Text, View, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { initialize, downloadCircuits, addIdentity, authenticate, claimCredential } from 'wira-module';
import { DeviceEventEmitter } from 'react-native';

export default function App() {
  const [loadingRegister, setLoadingRegister] = useState(false);
  const [loadingProof, setLoadingProof] = useState(false);
  const [loadingDownload, setLoadingDownload] = useState(false);
  const [data, setData] = useState<any>({});
  const [vc, setVc] = useState<any>({});
  const [downloadMessages, setDownloadMessages] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Add download listener
  DeviceEventEmitter.addListener('downloadInfo', (info) => {
    setDownloadMessages(info);
  });

  const handleRegister = async () => {
    setLoadingRegister(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const identityResponse = await addIdentity();
      if(!identityResponse.success) {
        setErrorMessage(identityResponse.error || 'Registration failed');
        return;
      }
      const identity = JSON.parse(identityResponse.identity);
      console.log('Identity added:', identity);

      setData({
        userDid: identity.did,
        userPk: identity.privateKey,
      })

      const authResponse = await fetch(
        'https://issuer.wirawallet.com/v2/did:polygonid:polygon:amoy:2qVQQPXS592Xj7wFJt4XoKKiUDzRx2S2tBJzPUfJGa/authentication?type=raw',
        {
          method: 'POST'
        }
      );

      if (!authResponse.ok) {
        setErrorMessage('Failed to get authentication message');
        return;
      }

      const authData = await authResponse.json();
      if (!authData.message) {
        setErrorMessage('Invalid authentication response');
        return;
      }

      const isuerResponse = await authenticate(authData.message, identity.did, identity.privateKey);
      if(!isuerResponse.success) {
        setErrorMessage(isuerResponse.error || 'Authentication failed');
        return;
      }

      const vcRequest = {
        "credentialSchema": "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json/KYCAgeCredential-v3.json",
        "type": "KYCAgeCredential",
        "credentialSubject": {
          "id": identity.did,
          "birthday": 19960424,
          "documentType": 2
        },
        "expiration": 1903357766
      };

      const vcResponse = await fetch(
        'https://issuer.wirawallet.com/v2/identities/did:polygonid:polygon:amoy:2qVQQPXS592Xj7wFJt4XoKKiUDzRx2S2tBJzPUfJGa/credentials',
        {
          method: 'POST',
          headers: {
            'authorization': 'Basic dXNlci1pc3N1ZXI6cGFzc3dvcmQtaXNzdWVy'
          },
          body: JSON.stringify(vcRequest)
        }
      );

      if (!vcResponse.ok) {
        setErrorMessage('Failed to get credential offer message');
        return;
      }

      const vcData = await vcResponse.json();

      const claimResponse = await fetch(
        `https://issuer.wirawallet.com/v2/identities/did:polygonid:polygon:amoy:2qVQQPXS592Xj7wFJt4XoKKiUDzRx2S2tBJzPUfJGa/credentials/${vcData.id}/offer?type=raw`,
        {
          method: 'GET',
          headers: {
            'authorization': 'Basic dXNlci1pc3N1ZXI6cGFzc3dvcmQtaXNzdWVy'
          },
        }
      )

      if (!claimResponse.ok) {
        setErrorMessage('Failed to get credential offer message');
        return;
      }

      const claimData = await claimResponse.json();
      console.log('Offer message received:', claimData);

      const claimResult = await claimCredential(claimData.universalLink, identity.did, identity.privateKey);
      if(!claimResult.success) {
        setErrorMessage(claimResult.error || 'Claiming credential failed');
        return;
      }

      console.log('Credential claimed:', claimResult.credentials);
      
      setVc(claimResult.credentials[0].info.credentialSubject);
      setSuccessMessage('Registered successfully');
    } catch (e: any) {
      console.log(e);
      setErrorMessage(e.message || 'Registration failed');
    } finally {
      setLoadingRegister(false);
    }
  };

  const handleZKProof = async () => {
    setLoadingProof(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const zkRequest = await fetch('https://0bb12tnp-3001.brs.devtunnels.ms/api/v1/zk-auth/request');
      if (!zkRequest.ok) {
        setErrorMessage('Failed to get ZK proof request message');
        return;
      }

      const zkData = await zkRequest.text();
      console.log('ZK proof request message:', zkData);

      if(!data.userDid || !data.userPk) {
        setErrorMessage('Missing identity data for ZK proof');
        return;
      }

      const proofResponse = await authenticate(zkData, data.userDid, data.userPk);
      if(!proofResponse.success) {
        setErrorMessage(proofResponse.error || 'ZK proof generation failed');
        return;
      }

      setSuccessMessage('ZK proof generated and validated successfully');
    } catch (e: any) {
      setErrorMessage(e.message || 'ZK proof generation failed');
    } finally {
      setLoadingProof(false);
    }
  };

  const handleDownload = async () => {
    setLoadingDownload(true);
    setErrorMessage('');
    setSuccessMessage('');
    setDownloadMessages('');
    try {
      let response = await initialize('');
      if(!response.success) {
        setErrorMessage(response.error || 'Registration failed');
        return;
      }

      response = await downloadCircuits('');
      if (!response.success) {
        setErrorMessage(response.error || 'Download failed');
        return;
      }
      setSuccessMessage('Download initiated successfully');
    } catch (e: any) {
      console.log(e);
      setErrorMessage(e.message || 'Download failed');
    } finally {
      setLoadingDownload(false);
    }
  };

  const renderDataItem = ({ item }: { item: any }) => (
    <Text style={styles.dataItem}>{item.key}: {item.value}</Text>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.button, loadingDownload && styles.buttonDisabled]}
        onPress={handleDownload}
        disabled={loadingDownload}
      >
        <View style={styles.buttonContent}>
          {loadingDownload && <ActivityIndicator size="small" color="#fff" style={styles.loader} />}
          <Text style={styles.buttonText}>Download circuits</Text>
        </View>
      </TouchableOpacity>
      
      {downloadMessages && (
        <View style={styles.dataContainer}>
          <Text style={styles.label}>Download Progress:</Text>
          <Text style={styles.dataItem}>{downloadMessages}</Text>
        </View>
      )}
      
      <TouchableOpacity
        style={[styles.button, loadingRegister && styles.buttonDisabled]}
        onPress={handleRegister}
        disabled={loadingRegister}
      >
        <View style={styles.buttonContent}>
          {loadingRegister && <ActivityIndicator size="small" color="#fff" style={styles.loader} />}
          <Text style={styles.buttonText}>Register</Text>
        </View>
      </TouchableOpacity>
      
      <View style={styles.dataContainer}>
        <Text style={styles.label}>DID Data:</Text>
        <FlatList
          data={Object.entries(data).map(([key, value]) => ({ key, value }))}
          renderItem={renderDataItem}
          keyExtractor={(item) => item.key}
        />
      </View>

      <View style={styles.dataContainer}>
        <Text style={styles.label}>Credential Data:</Text>
        <FlatList
          data={Object.entries(vc).map(([key, value]) => ({ key, value }))}
          renderItem={renderDataItem}
          keyExtractor={(item) => item.key}
        />
      </View>
      
      <TouchableOpacity
        style={[styles.button, loadingProof && styles.buttonDisabled]}
        onPress={handleZKProof}
        disabled={loadingProof}
      >
        <View style={styles.buttonContent}>
          {loadingProof && <ActivityIndicator size="small" color="#fff" style={styles.loader} />}
          <Text style={styles.buttonText}>Make ZK proof</Text>
        </View>
      </TouchableOpacity>
      
      {successMessage && <Text style={styles.success}>{successMessage}</Text>}
      {errorMessage && <Text style={styles.error}>{errorMessage}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  button: {
    backgroundColor: '#007bff',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginVertical: 10,
    width: '80%',
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loader: {
    marginRight: 10,
  },
  dataContainer: {
    marginVertical: 20,
    width: '100%',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  dataItem: {
    fontSize: 14,
    marginBottom: 5,
    color: '#666',
  },
  success: {
    color: '#28a745',
    marginTop: 20,
    fontSize: 16,
    fontWeight: 'bold',
  },
  error: {
    color: '#dc3545',
    marginTop: 20,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
