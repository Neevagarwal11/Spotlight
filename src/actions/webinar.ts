'use server'
import { WebinarFormState } from "@/store/useWebinarStore"
import { onAuthenticateuser } from "./auth"
import { prismaClient } from "@/lib/prismaClient"
import { revalidatePath } from "next/cache"
import { WebinarStatus } from "@prisma/client"


function combineDateTime(
    date: Date,
    timeStr : string,
    timeFormat: 'AM' | 'PM'
):Date{
    const [hoursStr , minutesStr] = timeStr.split(':')
    let hours = Number.parseInt(hoursStr, 10)
    const minutes = Number.parseInt(minutesStr || '0' , 10)

    if(timeFormat === "PM" && hours < 12){
        hours += 12
    }else if(timeFormat === "AM" && hours ===12){
        hours = 0
    }

    const result = new Date(date)
    result.setHours(hours,minutes,0,0)
    return result

}

export const createWebinar = async(formData:WebinarFormState) => {

    try{
        const user = await onAuthenticateuser()
        if(!user){
            return{status: 401 , message: "Unauthorized"}
        }


        if(!user.user?.subscription){
            return{ status : 402 , message: "Subscription Required"}
        }
        const presenterId = user.user?.id

        console.log('Form Data:' , formData , presenterId)
        if(!formData.basicInfo.webinarName){
            return {status: 404, message: "Webinar name is required"}
        }
        if(!formData.basicInfo.date){
            return{status: 404, message: "Webinar Date is required"}
        }
        if(!formData.basicInfo.time){
            return{status: 404, message: "Webinar Time is required"}
        }


        const combinedDateTime = combineDateTime(
            formData.basicInfo.date,
            formData.basicInfo.time,
            formData.basicInfo.timeFormat || "AM"
        )

        const now= new Date()

        if(combinedDateTime < now){
            return {
                status : 400,
                message: "Webinar date and time cannot be in the past"
            }
        }

         const webinar = await prismaClient.webinar.create({
            data:{
                title: formData.basicInfo.webinarName,
                description: formData.basicInfo.description || "",
                startTime: combinedDateTime,
                tags: formData.cta.tags || [],
                ctaLabel: formData.cta.ctaLabel,
                ctaType:formData.cta.ctaType,
                aiAgentId: formData.cta.aiAgent || null,
                priceId: formData.cta.priceId || null,
                lockChat : formData.additionalInfo.lockChat || false,
                couponCode: formData.additionalInfo.couponEnabled? formData.additionalInfo.couponCode : null,
                couponEnabled: formData.additionalInfo.couponEnabled || false,
                // presenterId: presenterId ?? undefined,
                presenterId : presenterId as string,
            },
         })

         revalidatePath('/')
         return{
            status:200,
            message : "Webinar created successfully",
            webinarId: webinar.id,
            webinarLink : `/webinar/${webinar.id}`
         }


    }catch(error){
        console.log('Error creating webinar:', error)
        return{
            status: 500,
            message:"Failed to create webinar. Please try again."
        }

    }


}

// TODO: update frontend to pass webinarStatus
export const getWebinarByPresenterId = async (presenterId:string, webinarStatus?: string) => {
    try{
        let statusFilter: WebinarStatusEnum | undefined;

        switch(webinarStatus){
            case 'upcoming':
                statusFilter = WebinarStatus.SCHEDULED
                break
            case 'ended':
                statusFilter= WebinarStatus.ENDED
                break
            default:
                statusFilter = undefined
        }     


        const webinar = await prismaClient.webinar.findMany({
            where: {presenterId, webinarStatus: statusFilter},
            include: {
                presenter:{
                    select:{
                        name:true,
                        stripeConnectId:true,
                        id:true,
                    },
                },
            },
        })
        return webinar
    }catch(error){
        console.log("Error fetching webinar..", error)
        return[]
    }
}

export const getWebinarById = async(webinarId: string) => {

    try{
        const webinar = await prismaClient.webinar.findUnique({
            where: {id: webinarId},
            include: {
                presenter:{
                    select:{
                        id:true,
                        name:true,
                        profileImage:true,
                        stripeConnectId:true,
                    }
                }
            }
        })
        return webinar
    }catch(error){
        console.log('Error fetching webinar' , error)
        throw new Error('Failed to fetch webinar')
    }
     
}

export const changeWebinarStatus = async(
    webinarId: string,
    status: WebinarStatus
) => {
    try{
        const webinar = await prismaClient.webinar.update({
            where:{
                id:webinarId,
            },
            data:{
                webinarStatus:status
            },
        });

        return{
            status:200,
            success: true,
            message: 'Webinar status updated successfully',   
            data : webinar
        }

    }catch(error){
        console.log('Error updating webinar status' , error)
        return{
            status:200,
            success: false,
            message: "Failed to update webinar status. Please try again."
        }
    }
}