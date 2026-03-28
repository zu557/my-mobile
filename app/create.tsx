import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Button, StyleSheet, TextInput, View } from 'react-native';
import { useNotes } from '../store/useNotes';

export default function CreateNote() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const addNote = useNotes((state) => state.addNote);
  const router = useRouter();

  const handleSave = () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert("Error", "Please fill in both fields");
      return;
    }
    addNote(title, content);
    router.back();
  };

  return (
    <View style={styles.container}>
      <TextInput 
        placeholder="Title" 
        style={styles.inputTitle} 
        value={title} 
        onChangeText={setTitle} 
      />
      <TextInput 
        placeholder="Write your note here..." 
        style={styles.inputBody} 
        multiline 
        value={content} 
        onChangeText={setContent} 
      />
      <Button title="Save Note" onPress={handleSave} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: 'white' },
  inputTitle: { fontSize: 22, fontWeight: 'bold', borderBottomWidth: 1, borderColor: '#eee', marginBottom: 20, padding: 10 },
  inputBody: { fontSize: 18, flex: 1, textAlignVertical: 'top', padding: 10 }
});