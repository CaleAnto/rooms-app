<template>
  <div class="rooms-wrapper">
    <div class="rooms-container">
      <div class="header">
        <h2>Rooms</h2>
        <button class="logout-btn" @click="logout">Logout</button>
      </div>

      <div v-if="user?.role === 'manager'" class="add-room">
        <input v-model="newRoomName" placeholder="Room name" />
        <input type="number" v-model.number="newRoomCapacity" placeholder="Capacity" />
        <button @click="addRoom">Add Room</button>
      </div>

      <ul class="room-list">
        <li v-for="room in rooms" :key="room.id" class="room-item">
          <div v-if="editingRoomId === room.id">
            <input v-model="editRoomName" placeholder="Room name" />
            <input type="number" v-model.number="editRoomCapacity" placeholder="Capacity" />
            <button @click="saveRoom(room.id)">Save</button>
            <button @click="cancelEdit">Cancel</button>
          </div>
          <div v-else>
            <strong>{{ room.name }}</strong> (Capacity: {{ room.capacity }})
            <div class="room-actions">
              <button @click="selectRoom(room)">Open</button>
              <button v-if="user?.role === 'manager'" @click="editRoom(room)">Edit</button>
              <button v-if="user?.role === 'manager'" @click="deleteRoom(room.id)">Delete</button>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSupabaseClient } from '../composables/useSupabaseClient'

const router = useRouter()
const supabase = useSupabaseClient()

const user = ref<any>(null)
const rooms = ref<any[]>([])
const newRoomName = ref('')
const newRoomCapacity = ref(0)

const editingRoomId = ref<string | null>(null)
const editRoomName = ref('')
const editRoomCapacity = ref(0)

onMounted(async () => {
  const { data } = await supabase.auth.getUser()
  if (!data.user) return router.push('/login')
  user.value = {
    ...data.user,
    role: data.user.user_metadata?.role || 'employee',
    sub: data.user.id
  }
  await fetchRooms()
})

const getAccessToken = async () => {
  const { data: sessionData } = await supabase.auth.getSession()
  return sessionData?.session?.access_token
}

// Logout
const logout = async () => {
  await supabase.auth.signOut()
  localStorage.removeItem('currentRoom')
  router.push('/login')
}

const fetchRooms = async () => {
  try {
    const token = await getAccessToken()
    const res = await fetch('/api/rooms', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    if (!res.ok) throw new Error(await res.text())
    rooms.value = await res.json()
  } catch (err: any) {
    alert('Error fetching rooms: ' + err.message)
  }
}

const addRoom = async () => {
  if (!newRoomName.value || !newRoomCapacity.value) return
  try {
    const token = await getAccessToken()
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name: newRoomName.value, capacity: newRoomCapacity.value })
    })
    if (!res.ok) throw new Error(await res.text())
    newRoomName.value = ''
    newRoomCapacity.value = 0
    await fetchRooms()
  } catch (err: any) {
    alert('Cannot add room: ' + err.message)
  }
}

const deleteRoom = async (id: string) => {
  try {
    const token = await getAccessToken()
    const res = await fetch(`/api/rooms/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    })
    if (!res.ok) throw new Error(await res.text())
    await fetchRooms()
  } catch (err: any) {
    alert('Cannot delete room: ' + err.message)
  }
}

const editRoom = (room: any) => {
  editingRoomId.value = room.id
  editRoomName.value = room.name
  editRoomCapacity.value = room.capacity
}

const cancelEdit = () => {
  editingRoomId.value = null
  editRoomName.value = ''
  editRoomCapacity.value = 0
}

const saveRoom = async (id: string) => {
  if (!editRoomName.value || !editRoomCapacity.value) return alert('Name and capacity required')
  try {
    const token = await getAccessToken()
    const res = await fetch(`/api/rooms/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name: editRoomName.value, capacity: editRoomCapacity.value })
    })
    if (!res.ok) throw new Error(await res.text())
    editingRoomId.value = null
    editRoomName.value = ''
    editRoomCapacity.value = 0
    await fetchRooms()
  } catch (err: any) {
    alert('Cannot update room: ' + err.message)
  }
}

const selectRoom = (room: any) => {
  localStorage.setItem('currentRoom', JSON.stringify(room))
  router.push({ path: '/Bookings', query: { roomId: room.id } })
}
</script>



<style scoped>
.rooms-wrapper {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 40px 20px;
  background: #f0f2f5;
  font-family: Arial, sans-serif;
}

.rooms-container {
  width: 100%;
  max-width: 600px;
  background: #fff;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.1);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.logout-btn {
  background-color: #e74c3c;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.3s;
}

.logout-btn:hover {
  background-color: #c0392b;
}

.add-room {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.add-room input {
  padding: 8px;
  font-size: 14px;
  border-radius: 6px;
  border: 1px solid #ccc;
  flex: 1;
}

.add-room button {
  padding: 8px 16px;
  font-size: 14px;
  border-radius: 6px;
  border: none;
  background-color: #3498db;
  color: white;
  cursor: pointer;
  transition: background 0.3s;
}

.add-room button:hover {
  background-color: #2980b9;
}

.room-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.room-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border-bottom: 1px solid #eee;
}

.room-actions button {
  margin-left: 8px;
  padding: 6px 12px;
  font-size: 14px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  transition: background 0.3s;
}

.room-actions button:first-child {
  background-color: #2ecc71;
  color: white;
}

.room-actions button:first-child:hover {
  background-color: #27ae60;
}

.room-actions button:last-child {
  background-color: #e74c3c;
  color: white;
}

.room-actions button:last-child:hover {
  background-color: #c0392b;
}
</style>
