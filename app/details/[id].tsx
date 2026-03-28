import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Button, StyleSheet, Text, View } from 'react-native';
import { useNotes } from '../../store/useNotes';

export default function NoteDetails() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const note = useNotes((state) => state.notes.find((n) => n.id === id));
  const deleteNote = useNotes((state) => state.deleteNote);

  if (!note) return <View style={styles.container}><Text>Note not found!</Text></View>;

  const confirmDelete = () => {
    Alert.alert("Delete", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => {
        deleteNote(note.id);
        router.back();
      }}
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{note.title}</Text>
      <Text style={styles.date}>{new Date(note.createdAt).toLocaleDateString()}</Text>
      <Text style={styles.content}>{note.content}</Text>
      <View style={{ marginTop: 40 }}>
        <Button title="Delete Note" color="red" onPress={confirmDelete} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: 'white' },
  title: { fontSize: 28, fontWeight: 'bold' },
  date: { color: '#666', marginBottom: 20 },
  content: { fontSize: 18, lineHeight: 26 }
});