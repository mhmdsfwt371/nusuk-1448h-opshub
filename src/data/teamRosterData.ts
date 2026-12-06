import { TeamMember } from '../types';

function makeMember(
  idx: number,
  aux: string,
  nameAr: string,
  nameEn: string,
  branch: string,
  branchEn: string,
  role = 'فني ميداني',
  status: TeamMember['status'] = 'active'
): TeamMember {
  return {
    id: `tm-${String(idx).padStart(3, '0')}`,
    aux,
    nameAr: nameAr.trim(),
    nameEn: nameEn.trim(),
    branch,
    branchEn,
    role,
    assignedTeam: status === 'candidate' ? 'قيد التوزيع' : branch === 'القيادة ومكة' ? 'قيادة وإشراف المشروع' : `فريق ${branch}`,
    status,
    notes: '',
  };
}

const riyadhCandidates = Array.from({ length: 10 }, (_, i) =>
  makeMember(14 + i, '', `موظف جديد (الرياض ${i + 1})`, 'NEW Candidate', 'الرياض', 'Riyadh', 'مرشح جديد', 'candidate')
);

const jeddahCandidates = Array.from({ length: 10 }, (_, i) =>
  makeMember(39 + i, '', `موظف جديد (جدة ${i + 1})`, 'NEW Candidate', 'جدة', 'Jeddah', 'مرشح جديد', 'candidate')
);

const dammamCandidates = Array.from({ length: 10 }, (_, i) =>
  makeMember(59 + i, '', `موظف جديد (دمام ${i + 1})`, 'NEW Candidate', 'دمام', 'Dammam', 'مرشح جديد', 'candidate')
);

export const INITIAL_TEAM_ROSTER: TeamMember[] = [
  // الرياض (13 موظف حالي + 10 مرشحين جدد)
  makeMember(1, '1012', 'كمال', 'Kamal Mostafa', 'الرياض', 'Riyadh'),
  makeMember(2, '4113', 'أحمد عبد القادر', 'Ahmed Abdelkader', 'الرياض', 'Riyadh'),
  makeMember(3, '4796', 'حمزة', 'hamza Raouf', 'الرياض', 'Riyadh'),
  makeMember(4, '9766', 'حسن', 'Hassan Mohamed', 'الرياض', 'Riyadh'),
  makeMember(5, '6401', 'محمد شهويز', 'mohamed shahwiz', 'الرياض', 'Riyadh'),
  makeMember(6, '8215', 'زيشان خان', 'Zeeshan Khan', 'الرياض', 'Riyadh'),
  makeMember(7, '8179', 'محمد عدنان', 'Mohd Adnan', 'الرياض', 'Riyadh'),
  makeMember(8, '8366', 'محمد رئيس', 'MUHAMMAD RAEES SALAH UDDIN', 'الرياض', 'Riyadh'),
  makeMember(9, '8349', 'شاه ذيب', 'MUHAMMAD SHAHZAIB MEHMOOD', 'الرياض', 'Riyadh'),
  makeMember(10, '8155', 'محمد صادق', 'MOHD SADIQ', 'الرياض', 'Riyadh'),
  makeMember(11, '8767', 'سيد أسجد', 'SYED ASJID ALI BUKHARI', 'الرياض', 'Riyadh'),
  makeMember(12, '8766', 'محمد عثمان', 'MUHAMMAD USMAN ARSHAD MEHMOOD', 'الرياض', 'Riyadh'),
  makeMember(13, '8868', 'محمد عويس منظور', 'MOHAMMAD AWAIS MANZOOR AHMED', 'الرياض', 'Riyadh'),
  ...riyadhCandidates,

  // جدة (15 موظف حالي + 10 مرشحين جدد)
  makeMember(24, '8869', 'عبد الخالق جبير', 'ABDUL KHALIQ Haider', 'جدة', 'Jeddah'),
  makeMember(25, '8365', 'بادا علي هاشم خان', 'BADAR ALI HASHIM', 'جدة', 'Jeddah'),
  makeMember(26, '8770', 'فيضان حافظ محمد حافظ', 'FAIZAN HAFEEZ HAFEEZ', 'جدة', 'Jeddah'),
  makeMember(27, '7498', 'حمود الطويل', 'Hamood Al Tawil', 'جدة', 'Jeddah'),
  makeMember(28, '8769', 'اكرام يوسف محمد يوسف', 'IKRAM YOUSAF MUHAMMAD', 'جدة', 'Jeddah'),
  makeMember(29, '8029', 'خالد فريد غلام', 'Khaleed Fareed', 'جدة', 'Jeddah'),
  makeMember(30, '8902', 'محمد فيضان', 'Mohammad Faizan', 'جدة', 'Jeddah'),
  makeMember(31, '8212', 'موهد سهيل', 'MOHD SUHAIL', 'جدة', 'Jeddah'),
  makeMember(32, '2104', 'مصطفي شطا', 'Moustafa Samy', 'جدة', 'Jeddah'),
  makeMember(33, '8905', 'محمد زيشان', 'Muhd Zeeshan', 'جدة', 'Jeddah'),
  makeMember(34, '8213', 'مشير', 'MUSHIR RIYASAT MIYAN', 'جدة', 'Jeddah'),
  makeMember(35, '9596', 'ميسر نوري', 'Myaser Nouri Galal Ali', 'جدة', 'Jeddah'),
  makeMember(36, '6413', 'أسامة محمد محمد الحارون', 'Osama Elharoun', 'جدة', 'Jeddah'),
  makeMember(37, '944', 'رمضان عباس', 'Ramdan Abbas', 'جدة', 'Jeddah'),
  makeMember(38, '4112', 'سيد ابراهيم', 'Sayed Ibrahim', 'جدة', 'Jeddah'),
  ...jeddahCandidates,

  // دمام (10 موظف حالي + 10 مرشحين جدد)
  makeMember(49, '2055', 'احمد العلي', 'Ahmed Al-Ali', 'دمام', 'Dammam'),
  makeMember(50, '25225252', 'احتشام علي', 'AHTASHAM ALI', 'دمام', 'Dammam'),
  makeMember(51, '3422', 'عزام نورى', 'Azam Noory', 'دمام', 'Dammam'),
  makeMember(52, '22522552', 'فرمان حسين', 'FARMAN HUSAIN', 'دمام', 'Dammam'),
  makeMember(53, '8169', 'كمران رشيد', 'Kamran Rasheed', 'دمام', 'Dammam'),
  makeMember(54, '1010', 'محمد غريب', 'Mohamed Ghareb', 'دمام', 'Dammam'),
  makeMember(55, '8773', 'محمد عادل', 'MUHAMMAD ADIL MUHAMMAD MUBEEN', 'دمام', 'Dammam'),
  makeMember(56, '8771', 'محمد اكبر', 'MUHAMMAD AKBAR HUSSAIN KHAN', 'دمام', 'Dammam'),
  makeMember(57, '9764', 'محمد ابصار', 'Muhammad Ibsar', 'دمام', 'Dammam'),
  makeMember(58, '8181', 'سلمان عبدالسلام', 'Sulemaan Abdul Salam', 'دمام', 'Dammam'),
  ...dammamCandidates,

  // القيادة والإشراف وفريق مكة (11 شخصًا)
  makeMember(69, '', 'مصطفى مجدي', 'Mostafa Magdy', 'القيادة ومكة', 'Makkah / Leadership', 'إشراف فريق مكة'),
  makeMember(70, '', 'بصير', 'Baseer', 'القيادة ومكة', 'Makkah / Leadership', 'فريق مكة / إشراف'),
  makeMember(71, '', 'أيمن', 'Ayman', 'القيادة ومكة', 'Makkah / Leadership', 'فريق مكة / إشراف'),
  makeMember(72, '', 'كريم', 'Karim', 'القيادة ومكة', 'Makkah / Leadership', 'فريق مكة / إشراف'),
  makeMember(73, '', 'محمد صلاح', 'Mohamed Salah', 'القيادة ومكة', 'Makkah / Leadership', 'فريق مكة / إشراف'),
  makeMember(74, '', 'محمد سعيد', 'Mohamed Said', 'القيادة ومكة', 'Makkah / Leadership', 'فريق مكة / إشراف'),
  makeMember(75, '', 'إسلام', 'Islam', 'القيادة ومكة', 'Makkah / Leadership', 'فريق مكة / إشراف'),
  makeMember(76, '', 'سمير', 'Samir', 'القيادة ومكة', 'Makkah / Leadership', 'فريق مكة / إشراف'),
  makeMember(77, '', 'محمد شكري', 'Shokry', 'القيادة ومكة', 'Makkah / Leadership', 'مدير التنفيذ الميداني'),
  makeMember(78, '', 'سيد لاشين', 'Lashen', 'القيادة ومكة', 'Makkah / Leadership', 'اختبارات السوفتوير QA'),
  makeMember(79, '', 'محمد صفوت', 'Safwat', 'القيادة ومكة', 'Makkah / Leadership', 'مدير المشروع PM'),
];
