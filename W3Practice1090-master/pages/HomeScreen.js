import React, { useState, useContext, useEffect, useRef } from 'react';
import {
  View, Text, SafeAreaView, StyleSheet,
  TouchableOpacity, ScrollView, Alert, TextInput, ActivityIndicator
} from 'react-native';
import { AuthContext } from '../context/AuthContext'; 
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';

export default function HomeScreen() {
  const navigation = useNavigation();
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedData, setScannedData] = useState(null);
  const [isScanning, setIsScanning] = useState(true); 
  const { userData, logout } = useContext(AuthContext);

  const [currentTime, setCurrentTime] = useState('Memuat jam...');
  const [note, setNote] = useState('');
  const [isPosting, setIsPosting] = useState(false); 
  const noteInputRef = useRef(null);

  const BASE_URL = "http://10.1.11.239:9000/api/presensi";

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('id-ID', { hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    console.log("=========================================");
    console.log("👤 User Data di HomeScreen:", userData);
    console.log("🆔 Cek field NIM:");
    console.log("  - nimMhs:", userData?.nimMhs);
    console.log("  - mhsNim:", userData?.mhsNim);
    console.log("  - nim_mhs:", userData?.nim_mhs);
    console.log("=========================================");
  }, [userData]);

  const handleBarCodeScanned = (scanResult) => {
    if (!isScanning) return;
    
    const { data } = scanResult;
    setIsScanning(false);

    try {
      const qrData = JSON.parse(data);
      setScannedData(qrData);

      Alert.alert(
        "QR Code Terdeteksi ✅",
        `📚 Mata Kuliah: ${qrData.kodeMk}\n📝 Pertemuan: ${qrData.pertemuanKe}\n🏠 Ruangan: ${qrData.ruangan}\n\nLanjutkan Presensi (Check-In)?`,
        [
          {
            text: "Batal",
            onPress: () => {
              setIsScanning(true);
              setScannedData(null);
            },
            style: "cancel"
          },
          {
            text: "✅ Ya, Check In",
            onPress: () => handleSubmitPresensi(qrData)
          },
        ]
      );
    } catch (error) {
      Alert.alert("Error QR Code", `Data QR code tidak valid.\nError: ${error.message}`);
      setIsScanning(true);
    }
  };

  // Di HomeScreen.js, bagian handleSubmitPresensi

  const handleSubmitPresensi = async (qrData) => {
      const now = new Date();
      const currentDate = now.toISOString().split('T')[0];
      const currentTimeFormatted = now.toLocaleTimeString('id-ID', { hour12: false });
      
      const nimMhs = userData?.nimMhs || userData?.mhsNim;
      
      if (!nimMhs) {
          Alert.alert("Error", "Data NIM tidak ditemukan. Silakan login ulang.");
          setIsScanning(true);
          return;
      }
      
      const payload = {
          kodeMk: qrData.kodeMk,
          course: qrData.course || "Mobile Programming",
          date: currentDate,
          jamPresensi: currentTimeFormatted,
          pertemuanKe: parseInt(qrData.pertemuanKe),
          status: "Present",
          nimMhs: nimMhs,
          ruangan: qrData.ruangan,
          dosenPengampu: qrData.dosenPengampu || "Tim Dosen TRPL"
      };

      setIsPosting(true);

      try {
          const response = await fetch(BASE_URL, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json'
              },
              body: JSON.stringify(payload)
          });
          
          if (response.ok) {
              Alert.alert(
                  "Berhasil!", 
                  "Presensi berhasil dicatat",
                  [
                      { 
                          text: "OK", 
                          onPress: () => {
                              setNote('');
                              setIsScanning(true);
                          } 
                      },
                      { 
                          text: "Lihat Riwayat", 
                          onPress: () => {
                              setNote('');
                              setIsScanning(true);
                              navigation.navigate('History'); 
                          } 
                      }
                  ]
              );
          } else {
              Alert.alert("Gagal", "Gagal menyimpan presensi");
              setIsScanning(true);
          }
      } catch (error) {
          Alert.alert("Error", "Koneksi gagal");
          setIsScanning(true);
      } finally {
          setIsPosting(false);
      }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <ActivityIndicator size="large" color="#0056A0" />
          <Text style={{ marginTop: 20 }}>Memeriksa izin kamera...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <MaterialIcons name="camera-alt" size={60} color="#666" />
          <Text style={styles.infoText}>Aplikasi membutuhkan akses kamera untuk memindai QR Code presensi!</Text>
          <TouchableOpacity style={styles.buttonRequest} onPress={requestPermission}>
            <Text style={styles.buttonText}>Aktifkan Kamera</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ padding: 20 }}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Attendance App</Text>
            <TouchableOpacity onPress={logout} style={styles.logoutButton}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.userInfoContainer}>
            <Text style={styles.userInfoText}>
              NIM: {userData?.nimMhs || userData?.mhsNim || userData?.originalNim || 'Belum terdaftar'}
            </Text>
            <Text style={styles.userInfoText}>
              Nama: {userData?.nama || userData?.mhsName || '-'}
            </Text>
            <Text style={styles.userInfoText}>
              Prodi: {userData?.prodi || '-'}
            </Text>
          </View>
          
          <Text style={styles.clockText}>🕐 {currentTime}</Text>
          
          <View style={styles.cameraContainer}>
            <CameraView 
              style={styles.camera} 
              facing="back" 
              onBarcodeScanned={isScanning ? handleBarCodeScanned : undefined}
              barcodeScannerSettings={{
                barcodeTypes: ["qr"],
              }}
            >
              <View style={styles.overlay}>
                <View style={styles.focusedContainer}>
                  <View style={[styles.cornerMarker, styles.topLeft]} />
                  <View style={[styles.cornerMarker, styles.topRight]} />
                  <View style={[styles.cornerMarker, styles.bottomLeft]} />
                  <View style={[styles.cornerMarker, styles.bottomRight]} />
                </View>
                <View style={styles.scanTextContainer}>
                  <Text style={styles.scanText}>Arahkan kamera ke QR Code</Text>
                  {!isScanning && (
                    <TouchableOpacity 
                      style={styles.scanAgainButton} 
                      onPress={() => setIsScanning(true)}
                    >
                      <Text style={styles.scanAgainText}>🔄 Scan Lagi</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </CameraView>
          </View>

          <View style={styles.noteContainer}>
            <Text style={styles.subtitle}>Catatan Kehadiran (Opsional)</Text>
            <TextInput
              ref={noteInputRef}
              style={styles.inputCatatan}
              placeholder="Tulis catatan kehadiran di sini..."
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
            />
          </View>

          {isPosting && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#0056A0" />
              <Text style={{ marginTop: 10 }}>Menyimpan data presensi...</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  content: { flexGrow: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  userInfoContainer: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  userInfoText: {
    fontSize: 14,
    color: '#0056A0',
    marginVertical: 2,
  },
  clockText: { fontSize: 20, fontWeight: 'bold', color: '#0056A0', marginBottom: 20, textAlign: 'center' },
  cameraContainer: {
    height: 400,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 20,
  },
  camera: {
    flex: 1,
  },
  noteContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    elevation: 2,
  },
  subtitle: { fontSize: 15, fontWeight: 'bold', color: '#333', marginBottom: 6 },
  inputCatatan: { 
    borderWidth: 1, 
    borderColor: '#ccc', 
    borderRadius: 8, 
    padding: 10, 
    marginTop: 12, 
    backgroundColor: '#fafafa',
    textAlignVertical: 'top',
    minHeight: 80,
  },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 14, letterSpacing: 1 },
  logoutButton: {
    backgroundColor: "#d9534f",
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 6
  },
  logoutText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14
  },
  infoText: {
    color: '#333',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  buttonRequest: {
    backgroundColor: '#0056A0',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginTop: 20,
    alignItems: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: 'center',
    alignItems: 'center',
  },
  focusedContainer: {
    position: 'absolute',
    top: '35%',
    left: '10%',
    width: '80%',
    height: '30%',
  },
  scanTextContainer: {
    position: 'absolute',
    bottom: 30,
    alignItems: 'center',
    width: '100%',
  },
  scanText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 10,
  },
  scanAgainButton: {
    backgroundColor: '#ffc107',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 5,
  },
  scanAgainText: {
    color: '#333',
    fontWeight: 'bold',
    fontSize: 14,
  },
  cornerMarker: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: '#00BFFF',
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  loadingContainer: {
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
});