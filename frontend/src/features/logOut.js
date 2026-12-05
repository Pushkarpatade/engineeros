import api from '../../utils/axios'

async function logOut() {
    try {
        localStorage.removeItem("engineeros_token")
        const { data } = await api.get("/api/auth/logout")
        return data
    } catch (error) {
        console.log(error)
        return null
    }
}

export default logOut
