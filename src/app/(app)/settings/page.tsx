
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2, PlusCircle, Upload, HardDriveDownload, HardDriveUpload, MoreVertical, UserPlus } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth, useFirestore, useUser, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, doc, setDoc, getDocs, query, where } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';

import { agencySettingsSchema, type AgencySettingsFormValues, staffSchema, type StaffFormValues } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { useSettings } from '@/context/SettingsContext';

import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Image from 'next/image';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type UserData = {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'staff';
    agencyId: string;
};

export default function SettingsPage() {
  const { toast } = useToast();
  const { settings, setSettings, backupData, restoreData } = useSettings();
  const { user: adminUser } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();

  const [staff, setStaff] = useState<UserData[]>([]);
  const [isStaffLoading, setIsStaffLoading] = useState(true);
  const [isAddStaffDialogOpen, setIsAddStaffDialogOpen] = useState(false);

  const restoreInputRef = React.useRef<HTMLInputElement>(null);

  const settingsForm = useForm<AgencySettingsFormValues>({
    resolver: zodResolver(agencySettingsSchema),
    defaultValues: settings,
  });
  
  const staffForm = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'staff',
    },
  });

  const fetchStaff = React.useCallback(async () => {
    if (!adminUser?.uid || !firestore) return;
    setIsStaffLoading(true);
    try {
      const usersRef = collection(firestore, 'users');
      // Query for users that belong to the current admin's agency
      const q = query(usersRef, where('agencyId', '==', adminUser.uid));
      const querySnapshot = await getDocs(q);
      const staffList: UserData[] = [];
      querySnapshot.forEach((doc) => {
        // Exclude the admin from the staff list
        if (doc.id !== adminUser.uid) {
          staffList.push({ id: doc.id, ...doc.data() } as UserData);
        }
      });
      setStaff(staffList);
    } catch (error: any) {
      if (error.code === 'permission-denied') {
        const permissionError = new FirestorePermissionError({
          path: 'users',
          operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
      } else {
        console.error("Error fetching staff: ", error);
        toast({
          variant: "destructive",
          title: "Error fetching staff",
          description: "Could not load staff members.",
        });
      }
    } finally {
      setIsStaffLoading(false);
    }
  }, [adminUser, firestore, toast]);

  React.useEffect(() => {
    settingsForm.reset(settings);
  }, [settings, settingsForm]);
  
  React.useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);


  const onSettingsSubmit = (values: AgencySettingsFormValues) => {
    setSettings(values);
    toast({
      title: 'Settings Saved',
      description: 'Your agency profile has been updated.',
    });
  };

  const onStaffSubmit = async (values: StaffFormValues) => {
    if (!adminUser || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Admin user not authenticated.' });
      return;
    }

    try {
      // Step 1: Create the user in Firebase Authentication.
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const newStaffUser = userCredential.user;

      // Step 2: Create the user document in Firestore with role and agencyId.
      const newUserDoc = {
        id: newStaffUser.uid,
        name: values.name,
        email: values.email,
        role: values.role,
        agencyId: adminUser.uid, // Associate staff with the admin's agency
      };
      await setDoc(doc(firestore, "users", newStaffUser.uid), newUserDoc);
      
      // Manually trigger a refetch of staff to update the UI
      await fetchStaff();
      
      toast({
          title: "Staff Added",
          description: `${values.name} has been added as ${values.role}.`,
      });

      setIsAddStaffDialogOpen(false);
      staffForm.reset();

    } catch (error: any) {
        let description = "An unexpected error occurred.";
        if (error.code === 'auth/email-already-in-use') {
            description = "This email address is already registered. Please use a different email.";
        } else if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
              path: `users/${newStaffUser.uid}`, // Approximate path
              operation: 'create',
              requestResourceData: {
                  email: values.email,
                  role: values.role,
                  agencyId: adminUser.uid
              }
            });
            errorEmitter.emit('permission-error', permissionError);
            return; // Stop execution
        }
        else {
            description = error.message;
        }

        toast({
            variant: "destructive",
            title: "Failed to add staff",
            description: description
        });
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>, fieldName: 'logo' | 'qrCodeImage') => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        settingsForm.setValue(fieldName, reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const logo = settingsForm.watch('logo');
  const qrCodeImage = settingsForm.watch('qrCodeImage');

  const handleBackup = () => {
    backupData();
    toast({
      title: 'Backup Successful',
      description: 'Your data has been exported successfully.',
    });
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      restoreData(file)
        .then(() => {
          toast({
            title: 'Restore Successful',
            description: 'Your data has been restored. The page will now reload.',
          });
          setTimeout(() => window.location.reload(), 2000);
        })
        .catch((error) => {
          toast({
            variant: 'destructive',
            title: 'Restore Failed',
            description: error.message || 'There was an error restoring your data.',
          });
        });
    }
  };

  return (
    <div>
      <PageHeader title="Settings" description="Manage your agency profile and data." />
      <Tabs defaultValue="profile">
        <TabsList className="grid w-full grid-cols-4 max-w-2xl">
          <TabsTrigger value="profile">Agency Profile</TabsTrigger>
          <TabsTrigger value="payment">Bank &amp; Payment</TabsTrigger>
          <TabsTrigger value="staff">Staff Accounts</TabsTrigger>
          <TabsTrigger value="backup">Backup &amp; Restore</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <Form {...settingsForm}>
            <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)} className="space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle>Agency Profile</CardTitle>
                  <CardDescription>This information will appear on invoices and tickets.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={settingsForm.control}
                    name="logo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Logo</FormLabel>
                        <FormControl>
                          <div className="flex items-center gap-4">
                            <div className="w-24 h-24 rounded-lg border border-dashed flex items-center justify-center bg-muted/50">
                              {logo ? (
                                <Image src={logo} alt="Company Logo" width={96} height={96} className="object-contain rounded-lg p-1" />
                              ) : (
                                <Upload className="h-8 w-8 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex flex-col gap-2">
                                <Input id="logo-upload" type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'logo')} />
                                <Label htmlFor="logo-upload" className="cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2">
                                    Upload Logo
                                </Label>
                                <p className="text-xs text-muted-foreground">PNG, JPG, SVG up to 1MB</p>
                            </div>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={settingsForm.control}
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Your Company Name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={settingsForm.control}
                      name="companyEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="contact@yourcompany.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={settingsForm.control}
                      name="companyPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Phone</FormLabel>
                          <FormControl>
                            <Input type="tel" placeholder="+91 12345 67890" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={settingsForm.control}
                    name="companyAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Address</FormLabel>
                        <FormControl>
                          <Input placeholder="123 Business Rd, Suite 100, Commerce City" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardContent>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={settingsForm.formState.isSubmitting}>
                      {settingsForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save All Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </form>
          </Form>
        </TabsContent>
         <TabsContent value="payment">
            <Form {...settingsForm}>
              <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)} className="space-y-8">
                <Card>
                    <CardHeader>
                      <CardTitle>Bank &amp; Payment Details</CardTitle>
                      <CardDescription>This information will appear on invoices.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                         <FormField
                            control={settingsForm.control}
                            name="bankName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Bank Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g., State Bank of India" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <FormField
                                control={settingsForm.control}
                                name="accountNumber"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Account Number</FormLabel>
                                    <FormControl>
                                      <Input placeholder="e.g., 1234567890" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                               <FormField
                                control={settingsForm.control}
                                name="ifscCode"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>IFSC Code</FormLabel>
                                    <FormControl>
                                      <Input placeholder="e.g., SBIN0001234" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                          </div>
                          <Separator />
                           <FormField
                              control={settingsForm.control}
                              name="qrCodeImage"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Payment QR Code</FormLabel>
                                  <FormControl>
                                    <div className="flex items-center gap-4">
                                      <div className="w-24 h-24 rounded-lg border border-dashed flex items-center justify-center bg-muted/50 p-1">
                                        {qrCodeImage ? (
                                          <Image src={qrCodeImage} alt="QR Code" width={96} height={96} className="object-contain" />
                                        ) : (
                                          <Upload className="h-8 w-8 text-muted-foreground" />
                                        )}
                                      </div>
                                      <div className="flex flex-col gap-2">
                                          <Input id="qr-upload" type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'qrCodeImage')} />
                                          <Label htmlFor="qr-upload" className="cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2">
                                              Upload QR Code
                                          </Label>
                                          <p className="text-xs text-muted-foreground">Upload your UPI/Payment QR code</p>
                                      </div>
                                    </div>
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                          />

                    </CardContent>
                     <CardContent>
                      <div className="flex justify-end">
                        <Button type="submit" disabled={settingsForm.formState.isSubmitting}>
                          {settingsForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Save All Changes
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
              </form>
          </Form>
        </TabsContent>
        <TabsContent value="staff">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Staff Management</CardTitle>
                <CardDescription>Add, view, and manage accounts for your staff members.</CardDescription>
              </div>
               <Button onClick={() => setIsAddStaffDialogOpen(true)}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Staff
                </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                   {isStaffLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : staff.length > 0 ? (
                    staff.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>{member.name}</TableCell>
                        <TableCell>{member.email}</TableCell>
                        <TableCell>{member.role}</TableCell>
                        <TableCell className="text-right">
                           <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                        No staff members added yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="backup">
          <Card>
            <CardHeader>
              <CardTitle>Backup &amp; Restore</CardTitle>
              <CardDescription>Export all your application data to a file, or restore it from a backup.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h3 className="font-semibold">Backup Data</h3>
                  <p className="text-sm text-muted-foreground">Download a JSON file containing all your data.</p>
                </div>
                <Button onClick={handleBackup}>
                  <HardDriveDownload className="mr-2 h-4 w-4" />
                  Backup Now
                </Button>
              </div>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h3 className="font-semibold">Restore Data</h3>
                  <p className="text-sm text-muted-foreground">Upload a JSON backup file to restore your application state.</p>
                </div>
                <Button variant="outline" onClick={() => restoreInputRef.current?.click()}>
                   <HardDriveUpload className="mr-2 h-4 w-4" />
                  Restore from File
                </Button>
                <Input 
                  type="file" 
                  className="hidden" 
                  ref={restoreInputRef} 
                  accept=".json"
                  onChange={handleRestore}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <Dialog open={isAddStaffDialogOpen} onOpenChange={setIsAddStaffDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Staff Member</DialogTitle>
            <DialogDescription>
              This will create a new user account and associate it with your agency.
            </DialogDescription>
          </DialogHeader>
          <Form {...staffForm}>
            <form onSubmit={staffForm.handleSubmit(onStaffSubmit)} className="space-y-4">
               <FormField
                  control={staffForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={staffForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="john.doe@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={staffForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                    control={staffForm.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="staff">Staff</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">Cancel</Button>
                </DialogClose>
                <Button type="submit" disabled={staffForm.formState.isSubmitting}>
                   {staffForm.formState.isSubmitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="mr-2 h-4 w-4" />
                  )}
                  Add Staff Member
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

    