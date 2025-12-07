<template>
  <div class="bookings-page">
    <h2>Bookings for {{ room?.name }}</h2>

    <button class="back-btn" @click="goBackToRooms">Back to Rooms</button>

    <div class="booking-form">
      <label>Start:</label>
      <input type="datetime-local" v-model="startTime" />
      <label>End:</label>
      <input type="datetime-local" v-model="endTime" />
      <button @click="createBooking">Book</button>
    </div>

    <ul class="bookings-list">
      <li v-for="b in bookings" :key="b.id">
        {{ formatDate(b.startTime) }} - {{ formatDate(b.endTime) }}
        ({{ b.userId === user.sub ? 'You' : b.userId }})
        <button v-if="canDelete(b)" @click="deleteBooking(b.id)">Delete</button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useSupabaseUser } from '../composables/useSupabaseUser'
import { useSupabaseClient } from '../composables/useSupabaseClient'
import { useRouter } from 'vue-router'

const router = useRouter()
const { getUser } = useSupabaseUser()
const rawUser = getUser()
const supabase = useSupabaseClient()

if (!rawUser?.user) router.push('/login')

const user = {
  ...rawUser.user,
  role: rawUser.user.user_metadata?.role || rawUser.user.role,
  sub: rawUser.user.id
}

const room = ref<any>(JSON.parse(localStorage.getItem('currentRoom') || '{}'))
const bookings = ref<any[]>([])
const startTime = ref('')
const endTime = ref('')

const fetchBookings = async () => {
  if (!room.value.id) return
  const res = await fetch(`/api/rooms/${room.value.id}`, {
    headers: { Authorization: `Bearer ${rawUser?.access_token}` }
  })
  if (!res.ok) return alert('Cannot fetch bookings')
  const data = await res.json()
  bookings.value = data.bookings || []
}

const createBooking = async () => {
  if (!startTime.value || !endTime.value) return alert('Start and End required')
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${rawUser?.access_token}`
    },
    body: JSON.stringify({ roomId: room.value.id, startTime: startTime.value, endTime: endTime.value })
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    return alert(error.statusMessage || 'Cannot create booking')
  }
  startTime.value = ''
  endTime.value = ''
}

const deleteBooking = async (id: string) => {
  const res = await fetch(`/api/bookings/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${rawUser?.access_token}` }
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    return alert(error.statusMessage || 'Cannot delete booking')
  }
}

const canDelete = (b: any) => {
  const now = Date.now()
  const startUTC = Date.parse(b.startTime)
  const isManager = user?.role === 'manager'
  const isOwner = String(b.userId) === String(user.sub)
  return isManager || (isOwner && startUTC > now)
}

const formatDate = (d: string) => new Date(d).toLocaleString()

const goBackToRooms = () => {
  localStorage.removeItem('currentRoom')
  router.push('/rooms')
}

let channel: any = null

const setupRealtime = () => {
  if (!room.value.id) return

  channel = supabase
    .channel(`room-${room.value.id}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'Booking',
        filter: user.role === 'manager' ? undefined : `userId=eq.${user.sub}`
      },
      (payload: any) => {
        console.log('Realtime payload:', payload)
        if (payload.eventType === 'INSERT') {
          if (!bookings.value.some(b => b.id === payload.new.id)) bookings.value.push(payload.new)
        } else if (payload.eventType === 'UPDATE') {
          const idx = bookings.value.findIndex(b => b.id === payload.new.id)
          if (idx !== -1) bookings.value[idx] = payload.new
        } else if (payload.eventType === 'DELETE') {
          bookings.value = bookings.value.filter(b => b.id !== payload.old.id)
        }
      }
    )
    .subscribe(status => {
      console.log('Realtime channel status:', status)
    })
}

onMounted(async () => {
  await fetchBookings()
  setupRealtime()
})

onUnmounted(() => {
  if (channel) {
    supabase.removeChannel(channel)
    channel = null
  }
})
</script>

<style scoped>
.bookings-page {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
}
.booking-form {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.bookings-list {
  list-style: none;
  padding: 0;
}
.bookings-list li {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  border-bottom: 1px solid #ccc;
}
.back-btn {
  margin-bottom: 10px;
}
</style>
