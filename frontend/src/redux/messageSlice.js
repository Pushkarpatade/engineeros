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
       },
       updateArtifactFile:(state,action)=>{
        const { fileName, content } = action.payload
        const art = state.artifacts?.[0]
        if (!art?.files) return
        const target = art.files.find(f => f.name === fileName)
        if (target) {
          target.content = content
        }
       }
    }
   
})

export const {setMessages,addMessage,setArtifacts,setIsLoading,setQuizResult,updateArtifactFile}=messageSlice.actions 
export default messageSlice.reducer

