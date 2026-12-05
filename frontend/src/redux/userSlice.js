import { createSlice } from "@reduxjs/toolkit"

const userSlice = createSlice({
    name: "user",
    initialState: {
        userData: null
    },
    reducers: {
        setUserdata: (state, action) => {
            state.userData = action.payload
        },
        updateUserProgress: (state, action) => {
            if (!state.userData) return
            state.userData = {
                ...state.userData,
                ...action.payload
            }
        }
    }
})

export const { setUserdata, updateUserProgress } = userSlice.actions
export default userSlice.reducer
