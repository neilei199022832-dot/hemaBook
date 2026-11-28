import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { uid } from 'radash'
import type { ModalName } from '@/models/ModalName'

export const useModalsStore = defineStore('modals', () => {
  // State
  const openedModals = ref<Map<ModalName, string[]>>(new Map())

  // Actions
  const createModalSid = () => uid(20)

  const open = (modalName: ModalName, sid?: string) => {
    const modalSid = sid || createModalSid()
    const sids = openedModals.value.get(modalName)
    if (sids) {
      sids.push(modalSid)
      return
    }
    openedModals.value.set(modalName, [modalSid])
  }

  const close = (modalName: ModalName) => {
    openedModals.value.delete(modalName)
  }

  // Getters
  const isModalOpen = computed(() => (modalName: ModalName, sid?: string) => {
    const sids = openedModals.value.get(modalName)
    if (!sids) return false
    return sid ? sids.includes(sid) : !!sids.length
  })

  return { openedModals, open, close, isModalOpen, createModalSid }
})
