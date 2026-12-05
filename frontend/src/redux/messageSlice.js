import { createSlice } from "@reduxjs/toolkit";

const messageSlice=createSlice({
    name:"message",
    initialState:{
      messages:[],
      artifacts:[],
      isLoading:false,
      quizResults:{}
    },
    reducers:{
       setMessages:(state,action)=>{
        state.messages=action.payload
       },
        addMessage:(state,action)=>{
        state.messages.push(action.payload)
       },
       setArtifacts:(state,action)=>{
        state.artifacts=action.payload
       },
       setIsLoading:(state,action)=>{
        state.isLoading=action.payload
       },
       setQuizResult:(state,action)=>{
        const { artifactId, result } = action.payload
        if (artifactId) {
          state.quizResults[artifactId] = result
        }
       }
    }
   
})

export const {setMessages,addMessage,setArtifacts,setIsLoading,setQuizResult}=messageSlice.actions 
export default messageSlice.reducer

