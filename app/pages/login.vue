<template>
  <div class="login-wrapper">
    <div class="login-container">
      <h2>Login / Register</h2>
      <input v-model="email" type="email" placeholder="Email" />
      <input v-model="password" type="password" placeholder="Password" />
      <select v-model="role">
        <option value="employee">Employee</option>
        <option value="manager">Manager</option>
      </select>

      <button @click="handleLogin">Login</button>
      <button @click="handleRegister">Register</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useSupabaseUser } from '../composables/useSupabaseUser'
import { useRouter } from 'vue-router'

const router = useRouter()
const { login, register } = useSupabaseUser()

const email = ref('')
const password = ref('')
const role = ref<'employee' | 'manager'>('employee')

const handleLogin = async () => {
  try {
    const user = await login(email.value, password.value)
    alert(`Logged in as ${user.role}`)
    router.push('/rooms')
  } catch (err: any) {
    alert(err.message)
  }
}

const handleRegister = async () => {
  try {
    await register(email.value, password.value, role.value)
    alert('Registered! Please login.')
  } catch (err: any) {
    alert(err.message)
  }
}
</script>

<style scoped>
.login-wrapper {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #f0f2f5;
  font-family: Arial, sans-serif;
}

.login-container {
  width: 100%;
  max-width: 400px;
  padding: 30px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
  gap: 15px;
  text-align: center;
}

.login-container h2 {
  margin-bottom: 10px;
  color: #333;
}

.login-container input,
.login-container select {
  padding: 10px;
  font-size: 16px;
  border-radius: 8px;
  border: 1px solid #ccc;
  width: 100%;
  box-sizing: border-box;
}

.login-container button {
  padding: 10px;
  font-size: 16px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  background-color: #4CAF50;
  color: white;
  transition: background 0.3s;
}

.login-container button:hover {
  background-color: #45a049;
}
</style>
