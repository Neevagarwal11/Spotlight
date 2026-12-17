"use server"

import { stripe } from "@/lib/stripe";
import { onAuthenticateuser } from "./auth";
import { Stripe } from "stripe";
import { prismaClient } from "@/lib/prismaClient";


export const getAllProductsFromStripe = async() =>{

    try{
        const currentUser = await onAuthenticateuser();
        if(!currentUser.user){
            return{status:401, error:'User not authenticated' , success: false}
        }

        if(!currentUser.user.stripeConnectId){
            return{
                error:"User not connected to Stripe",
                status: 401,
                success : false,
            }
        }

        const products = await stripe.products.list(
            {},
            {
                stripeAccount: currentUser.user.stripeConnectId,
            }
        )

        return{
            products:products.data,
            status:200,
            success: true,
        }

    }catch(error){
        console.log('Error getting products from Stripe' , error)
        return{
            error:"Error getting products from Stripe",
            status: 500,
            success: false
        }

    }

}

export const onGetStripeClientSecret = async (email:string , userId: string) =>{
    try{
        let customer : Stripe.Customer 
        const existingCustomer = await stripe.customers.list({email:email});
        if(existingCustomer.data.length >0){
            customer = existingCustomer.data[0]
        }else{
            customer = await stripe.customers.create({
                email:email,
                metadata:{
                    userId: userId,
                },
            })
        }

        await prismaClient.user.update({
            where : {id:userId},
            data:{
                stripeCustomerId: customer.id
            },
        })

        const priceId = process.env.SUBSCRIPTION_PRICE_ID
        const subscription = await stripe.subscriptions.create({
            customer: customer.id,
            items: [{price: priceId}],
            payment_behavior: 'default_incomplete',
            expand: ['latest_invoice.payment_intent'],
            metadata:{
                userId:userId,
            },
        })

        const paymentIntent = (subscription.latest_invoice as Stripe.Invoice).payment_intent as Stripe.PaymentIntent;

        return{
            status: 200,
            secret : paymentIntent.client_secret,
            customerId: customer.id
        }
       
    }catch(error){
        console.log('Subscription creation error:' , error)
        return{
            status:400,
            message: "Failed to create subscription "
        }

    }
}



export const updateSubscription = async(subscription: Stripe.Subscription) => {
    try{
        const userId = subscription.metadata.userId

        await prismaClient.user.update({
            where:{id: userId}, 
            data:{
                subscription: subscription.status === 'active' ? true : false,
            },
        })
    }catch(error){
        console.log('Error updating subscription' , error )
    }
}

export const createCheckoutLink = async (
    priceId: string,
    stripeId: string | null,
    webinarId: string,
    userId: string,
    findProduct?: boolean
) => {
    try {
        if (!priceId || priceId === 'no-price') {
            return {
                status: 400,
                success: false,
                error: 'No product price configured for this webinar',
            }
        }

        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

        const sessionParams: Stripe.Checkout.SessionCreateParams = {
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            mode: 'payment',
            allow_promotion_codes: true,
            success_url: `${baseUrl}/live-webinar/${webinarId}?checkout=success`,
            cancel_url: `${baseUrl}/live-webinar/${webinarId}?checkout=cancelled`,
            metadata: {
                attendeeId: userId,
                webinarId,
                ...(findProduct ? { source: 'webinar_cta' } : {}),
            },
        }

        const session = stripeId
            ? await stripe.checkout.sessions.create(sessionParams, {
                  stripeAccount: stripeId,
              })
            : await stripe.checkout.sessions.create(sessionParams)

        return {
            sessionUrl: session.url,
            status: 200,
            success: true,
        }
    } catch (error) {
        console.log('Error creating checkout link', error)
        return {
            error: 'Error creating checkout link',
            status: 500,
            success: false,
        }
    }
}