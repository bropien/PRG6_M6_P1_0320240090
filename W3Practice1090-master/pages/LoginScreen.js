import React, {useState, useContext} from "react";
import { View,TextInput,Button, Alert } from "react-native";
import { AuthContext } from "../context/AuthContext";
import axios from "axios";

const BASE_URL = "http://10.1.11.115:9000/api/presensi";

export default function LoginScreen({ navigation }) {
    const {login}=useContext(AuthContext);
    const [nim,setNim] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = async () => {
        try {
            const res = await axios.post(
                BASE_URL + "/login",
                {nim, password},
                {headers: {authcode:"astratech@123",},
            },
            );

            if (res.data.code === 200 && res.data.data) {
                login(res.data.data);
            }else {
                Alert.alert("Login Gagal", res.data.message);
            }
            
        } catch (error) {
            Alert.alert("Error", "Terjadi kesalahan saat login");
        }
    };

    return (
        <View style={{padding:20}}>
            <TextInput
                placeholder="NIM"
                value={nim}
                onChangeText={setNim}
                style={{borderWidth:1,marginBottom:10}} 
            />
            <TextInput
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                style={{borderWidth:1,marginBottom:10}}
                secureTextEntry
            />
            <Button title="Login" onPress={handleLogin}/>
        </View>
    );
}

