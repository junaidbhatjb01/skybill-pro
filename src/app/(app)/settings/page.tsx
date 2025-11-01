
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2, PlusCircle, Upload, HardDriveDownload, HardDriveUpload, MoreVertical, UserPlus, Trash2, Check, Palette } from 'lucide-react';
import React, { useState, useEffect } from 'react';

import { agencySettingsSchema, type AgencySettingsFormValues, staffSchema, type StaffFormValues } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { useSettings, type ThemeName, type TemplateName } from '@/context/SettingsContext';
import { useUsers, type StoredUser } from '@/context/UserContext';
import { useData } from '@/context/DataContext';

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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

const themes: { name: ThemeName, label: string, colors: [string, string, string] }[] = [
    { name: 'forest', label: 'Forest', colors: ['bg-[#E8E6DB]', 'bg-[#4A674A]', 'bg-[#E1B000]'] },
    { name: 'ocean', label: 'Ocean', colors: ['bg-[#F0F8FF]', 'bg-[#007BFF]', 'bg-[#66B2FF]'] },
    { name: 'sunset', label: 'Sunset', colors: ['bg-[#26211d]', 'bg-[#FF6B00]', 'bg-[#FFD700]'] },
    { name: 'midnight', label: 'Midnight', colors: ['bg-[#0B1526]', 'bg-[#FFFFFF]', 'bg-[#3A4A63]'] },
];

const templates: { name: TemplateName, label: string, description: string }[] = [
    { name: 'modern', label: 'Modern', description: 'Clean and contemporary design.' },
    { name: 'classic', label: 'Classic', description: 'Traditional and formal layout.' },
    { name: 'creative', label: 'Creative', description: 'Stylish and unique presentation.' },
]


export default function SettingsPage() {
  const { toast } = useToast();
  const { settings, setSettings } = useSettings();
  const { backupData, restoreData } = useData();
  const { users, addUser, updateUser, deleteUser, isLoading: isUsersLoading } = useUsers();

  const [staff, setStaff] = useState<StoredUser[]>([]);
  const [isAddStaffDialogOpen, setIsAddStaffDialogOpen] = useState(false);
  const [editingSalary, setEditingSalary] = useState<Record<string, string>>({});

  useEffect(() => {
    setStaff(users.filter(u => u.role !== 'admin'));
  }, [users]);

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


  React.useEffect(() => {
    settingsForm.reset(settings);
  }, [settings, settingsForm]);
  

  const onSettingsSubmit = (values: AgencySettingsFormValues) => {
    setSettings(values);
    toast({
      title: 'Settings Saved',
      description: 'Your changes have been saved successfully.',
    });
  };

  const onStaffSubmit = async (values: StaffFormValues) => {
    addUser(values);
      
    toast({
        title: "Staff Added",
        description: `${values.name} has been added as ${values.role}.`,
    });

    setIsAddStaffDialogOpen(false);
    staffForm.reset();
  };

  const handleSalaryChange = (userId: string, value: string) => {
    setEditingSalary(prev => ({...prev, [userId]: value}));
  }

  const handleSaveSalary = (userId: string) => {
    const salary = parseFloat(editingSalary[userId]);
    if (!isNaN(salary)) {
      updateUser(userId, { salary });
      toast({
        title: 'Salary Updated',
        description: `Salary has been updated for the staff member.`,
      });
      setEditingSalary(prev => {
        const newState = {...prev};
        delete newState[userId];
        return newState;
      });
    } else {
       toast({
        variant: 'destructive',
        title: 'Invalid Salary',
        description: `Please enter a valid number for the salary.`,
      });
    }
  }

  const handleDeleteStaff = (userId: string, name: string) => {
    deleteUser(userId);
    toast({
        title: "Staff Member Removed",
        description: `${name} has been removed.`,
    });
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
  const currentTheme = settingsForm.watch('theme');
  const currentTemplate = settingsForm.watch('template');


  const handleBackup = () => {
    const allData = backupData();
    const backup: { [key: string]: any } = { ...allData, agencySettings: settings };
    
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skybill-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: 'Backup Successful',
      description: 'Your data has been exported successfully.',
    });
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const restored = JSON.parse(e.target?.result as string);
          if (restored.agencySettings) {
            setSettings(restored.agencySettings);
          }
          restoreData(restored);
          toast({
            title: 'Restore Successful',
            description: 'Your data has been restored. The page will now reload.',
          });
          setTimeout(() => window.location.reload(), 2000);
        } catch (error: any) {
          toast({
            variant: 'destructive',
            title: 'Restore Failed',
            description: error.message || 'There was an error restoring your data.',
          });
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div>
      <PageHeader title="Settings" description="Manage your agency profile, appearance, and data." />
      <Tabs defaultValue="profile">
        <TabsList className="grid w-full grid-cols-5 max-w-4xl">
          <TabsTrigger value="profile">Agency Profile</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="payment">Bank &amp; Payment</TabsTrigger>
          <TabsTrigger value="staff">Staff Accounts</TabsTrigger>
          <TabsTrigger value="backup">Backup &amp; Restore</TabsTrigger>
        </TabsList>
        
        <Form {...settingsForm}>
          <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)} className="space-y-8">
            <TabsContent value="profile">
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
                </Card>
            </TabsContent>
            
            <TabsContent value="appearance">
               <Card>
                <CardHeader>
                  <CardTitle>Appearance</CardTitle>
                  <CardDescription>Customize the look and feel of your application and documents.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                   <div>
                    <h3 className="text-lg font-medium mb-4">Application Theme</h3>
                    <FormField
                      control={settingsForm.control}
                      name="theme"
                      render={({ field }) => (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {themes.map((theme) => (
                            <div key={theme.name} onClick={() => field.onChange(theme.name)} className="cursor-pointer">
                              <div className={cn(
                                'p-2 rounded-lg border-2',
                                currentTheme === theme.name ? 'border-primary' : 'border-transparent'
                              )}>
                                <div className="space-y-1.5 rounded-md bg-card p-3 shadow-sm">
                                  <div className="flex items-center gap-2">
                                    <span className={cn('h-2 w-2 rounded-full', theme.colors[0])} />
                                    <span className={cn('h-2 w-2 rounded-full', theme.colors[1])} />
                                    <span className={cn('h-2 w-2 rounded-full', theme.colors[2])} />
                                  </div>
                                  <p className="font-medium text-sm capitalize">{theme.label}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    />
                  </div>
                  
                  <Separator />

                  <div>
                    <h3 className="text-lg font-medium mb-4">Invoice & Ticket Template</h3>
                     <FormField
                      control={settingsForm.control}
                      name="template"
                      render={({ field }) => (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {templates.map((template) => (
                            <Card 
                                key={template.name} 
                                onClick={() => field.onChange(template.name)} 
                                className={cn(
                                    'cursor-pointer transition-all',
                                    currentTemplate === template.name ? 'border-primary ring-2 ring-primary' : 'hover:shadow-md'
                                )}
                            >
                                <CardHeader>
                                    <div className="flex justify-between items-center">
                                       <CardTitle className="text-lg">{template.label}</CardTitle>
                                       {currentTemplate === template.name && <Check className="h-5 w-5 text-primary" />}
                                    </div>
                                    <CardDescription>{template.description}</CardDescription>
                                </CardHeader>
                            </Card>
                          ))}
                        </div>
                      )}
                    />
                  </div>

                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="payment">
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
                </Card>
            </TabsContent>
            
            <TabsContent value="staff"></TabsContent>
            <TabsContent value="backup"></TabsContent>

            <div className="flex justify-end sticky bottom-0 py-4 bg-background/80 backdrop-blur-sm z-10">
              <Button type="submit" disabled={settingsForm.formState.isSubmitting}>
                {settingsForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save All Changes
              </Button>
            </div>
          </form>
        </Form>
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
                   {isUsersLoading ? (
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
                           <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <div className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-destructive focus:text-destructive">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            <span>Delete</span>
                                        </div>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete the account for {member.name}.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDeleteStaff(member.id, member.name)}>
                                        Continue
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                              </DropdownMenuContent>
                           </DropdownMenu>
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
          
          <Card className="mt-6">
            <CardHeader>
                <CardTitle>Manage Salaries</CardTitle>
                <CardDescription>Set and update monthly salaries for your staff.</CardDescription>
            </CardHeader>
            <CardContent>
               <div className="space-y-4">
                  {isUsersLoading ? (
                     <div className="flex justify-center items-center h-24">
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                      </div>
                  ) : staff.length > 0 ? (
                    staff.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <div>
                          <p className="font-medium">{member.name}</p>
                          <p className="text-sm text-muted-foreground">{member.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                           <Input 
                            type="number"
                            placeholder="Enter salary"
                            className="w-32"
                            value={editingSalary[member.id] ?? member.salary ?? ''}
                            onChange={(e) => handleSalaryChange(member.id, e.target.value)}
                           />
                           <Button 
                              size="sm" 
                              onClick={() => handleSaveSalary(member.id)}
                              disabled={!editingSalary[member.id]}
                            >
                              Save
                            </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                     <p className="text-center text-muted-foreground py-4">No staff members to manage.</p>
                  )}
               </div>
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
