// Nội dung bốn dự án demo. Mỗi hàm là một câu chuyện, đọc từ trên xuống theo thời gian.
// Số ngày là khoảng cách tới ngày demo: -38 là 38 ngày trước, 12 là 12 ngày sau.
import * as s from './demo-stage.js'
import { updateAcceptance, submitAcceptance } from '../src/services/acceptance.service.js'
import { decideOnBehalf as decideDesignOnBehalf } from '../src/services/design.service.js'
import { rejectChangeOrder } from '../src/services/change-order.service.js'
import { decideAsCustomer as decideOrderAsCustomer } from '../src/services/change-order.service.js'
import { createRequest as createWarranty, assignRequest, rejectRequest } from '../src/services/warranty.service.js'
import { createComment } from '../src/services/comment.service.js'
import { updateProjectStatus } from '../src/services/project.service.js'

// Dự án chính của buổi demo: đang lắp đồ gỗ, mọi bước tiếp theo để dành làm trực tiếp trước hội đồng.
const apartment1508 = async ({ long, hanh, binh, chau, kien, hai }, { maiAnh }) => {
  const customer = maiAnh.user
  s.at(-52)
  const id = await s.openProject(long, {
    name: 'Căn hộ 1508, chung cư Hồng Hà', customerId: maiAnh.id, projectType: 'RESIDENTIAL',
    address: 'Căn 1508, chung cư Hồng Hà, Long Biên, Hà Nội',
    description: 'Cải tạo và làm mới nội thất căn hai phòng ngủ 74 m² cho gia đình bốn người. Chủ nhà cần nhận nhà trước Tết.',
    startDate: s.day(-35), endDate: s.day(10), budget: 72000000,
  }, [[hanh, 'DEPUTY'], [chau, 'DESIGNER'], [binh, 'WORKER'], [kien, 'WORKER'], [hai, 'WORKER']])
  await updateProjectStatus(id, 'IN_PROGRESS', long)

  // Thiết kế: khách yêu cầu sửa hai lần rồi mới chốt.
  s.at(-50, '10:00')
  const plan = await s.shareDesign(id, 'Mặt bằng bố trí nội thất', 'Toàn bộ căn hộ', '1508-mat-bang-v1.png', 'Phương án đầu sau buổi khảo sát', chau)
  s.at(-49, '20:30')
  await s.answerDesign(plan, false, 'Bàn học của bé đang quay lưng ra cửa, tối. Chuyển ra sát cửa sổ giúp chị.', customer)
  s.at(-47, '15:00')
  const planV2 = await s.shareVersion(plan.id, '1508-mat-bang-v2.png', 'Bàn học ra sát cửa sổ, giường kê dọc tường', chau)
  s.at(-46, '21:00')
  await s.answerDesign(planV2, true, undefined, customer)
  s.at(-45, '11:00')
  const kitchen = await s.shareDesign(id, 'Mặt đứng tủ bếp', 'Tủ trên và tủ dưới, dài 4,2 m', '1508-tu-bep-v1.png', undefined, chau)
  s.at(-44, '20:10')
  await s.answerDesign(kitchen, false, 'Chị cao 1m55, với tủ trên không tới. Hạ xuống thấp hơn được không em?', customer)
  s.at(-42, '14:30')
  const kitchenV2 = await s.shareVersion(kitchen.id, '1508-tu-bep-v2.png', 'Hạ đáy tủ trên 10 cm, còn 1.450 mm so với sàn', chau)
  const wardrobe = await s.shareDesign(id, 'Tủ áo phòng ngủ chính', 'Kịch trần, bốn cánh mở', '1508-tu-ao.png', undefined, chau)
  s.at(-41, '20:45')
  await s.answerDesign(kitchenV2, true, undefined, customer)
  await s.answerDesign(wardrobe, true, undefined, customer)

  s.at(-40)
  const contractId = await s.draftContract(id, {
    code: 'HĐ-1508/HH', notes: 'Hoàn thành trong 45 ngày. Bảo hành 12 tháng từ ngày bàn giao.',
  }, [
    ['Phần thô', 'Tháo dỡ tủ bếp cũ, vận chuyển phế thải', 'gói', 1, 3500000],
    ['Phần thô', 'Trần thạch cao phẳng khung xương chìm', 'm²', 32, 260000],
    ['Phần thô', 'Sơn bả tường trong nhà', 'm²', 145, 85000],
    ['Phần thô', 'Đi lại điện chiếu sáng, lắp đèn âm trần', 'bộ', 18, 450000],
    ['Phần thô', 'Sàn gỗ công nghiệp 12 mm', 'm²', 52, 375000],
    ['Bếp', 'Tủ bếp dưới, thùng MDF chống ẩm, cánh acrylic', 'md', 4.2, 3800000],
    ['Bếp', 'Tủ bếp trên, thùng MDF chống ẩm, cánh acrylic', 'md', 4.2, 3600000],
    ['Bếp', 'Mặt đá thạch anh bàn bếp', 'md', 4.2, 3200000],
    ['Bếp', 'Kính cường lực ốp bếp', 'md', 4.2, 1100000],
    ['Phòng khách', 'Kệ tivi và vách ốp MDF phủ melamine vân gỗ', 'm²', 7.5, 2400000],
    ['Phòng ngủ chính', 'Tủ áo cánh mở kịch trần', 'm²', 6.6, 2900000],
    ['Phòng ngủ chính', 'Giường 1m8 bọc đầu giường', 'chiếc', 1, 12500000],
    ['Phòng ngủ chính', 'Tab đầu giường', 'chiếc', 2, 1600000],
    ['Phòng ngủ con', 'Tủ áo cánh mở', 'm²', 4.4, 2900000],
    ['Phòng ngủ con', 'Giường 1m2 có ngăn kéo', 'chiếc', 1, 9800000],
    ['Phòng ngủ con', 'Bàn học kèm giá sách', 'bộ', 1, 8900000],
    ['Hoàn thiện', 'Vệ sinh công nghiệp trước bàn giao', 'gói', 1, 1815000],
  ], long)
  s.at(-38, '10:00')
  await s.sign(contractId, -38, long)
  s.at(-38, '11:00')
  await s.agreePlan(id, [
    ['Đợt 1: Tạm ứng khi ký hợp đồng', 40, -35],
    ['Đợt 2: Đồ gỗ về tới công trình', 35, 0],
    ['Đợt 3: Quyết toán khi bàn giao', 20, 12, 'SETTLEMENT'],
    ['Giữ lại bảo hành 12 tháng', 5, 377, 'WARRANTY'],
  ], 'Chị xem giúp em lịch thanh toán theo hợp đồng vừa ký', long, customer)
  s.at(-37, '14:00')
  await s.collect(id, 1, '50000000', -37, 'Chuyển khoản lần 1', long)
  s.at(-35, '09:30')
  await s.collect(id, 1, undefined, -35, 'Chuyển khoản phần còn lại của đợt 1', long)

  // Thi công phần thô
  await s.finishTask(id, long, { title: 'Triển khai bản vẽ sản xuất tủ bếp và tủ áo', to: chau, department: 'DESIGN', priority: 'HIGH', from: -37, done: -35, due: -34, photos: ['1508-tu-ao.png', '1508-tu-bep-v2.png'] })
  await s.finishTask(id, long, { title: 'Tháo dỡ tủ bếp cũ, dọn phế thải', description: 'Che chắn hành lang, đăng ký thang hàng với ban quản lý tòa nhà.', to: hai, from: -35, done: -34, due: -33, scores: [4, 5], photos: ['1508-thao-do.jpg'] })
  await s.finishTask(id, long, { title: 'Đi lại dây điện chiếu sáng và ổ cắm', to: kien, department: 'TECHNICAL', priority: 'HIGH', from: -33, done: -31, due: -30, scores: [5, 4], photos: ['1508-dien-tran-bep.jpg'] })
  await s.buyMaterial(id, 'Trần thạch cao', { from: -33, name: 'Tấm thạch cao 9 mm kèm khung xương', quantity: 34, unit: 'm²', neededOn: -31, amount: '3230000', deliveries: [[-31, 34, 'Đủ hàng']], invoice: { amount: '3400000', note: 'Theo hóa đơn, thêm phí vận chuyển 170.000 đồng' } }, hai, long)
  await s.finishTask(id, long, { title: 'Đóng trần thạch cao phòng khách', to: hai, from: -31, done: -27, due: -27, scores: [5, 5], photos: ['1508-tran-den.jpg'] })

  // Phát sinh 01: khách chốt thêm tủ giày sau khi đã ký hợp đồng.
  s.at(-28, '10:00')
  const planV3 = await s.shareVersion(plan.id, '1508-mat-bang-v3.png', 'Thêm tủ giày cạnh cửa ra vào', chau)
  s.at(-28, '11:30')
  const shoes = await s.sendChangeOrder(contractId, {
    title: 'Thêm tủ giày cạnh cửa ra vào', reason: 'Gia đình bốn người, chị Mai Anh muốn có chỗ để giày ngay cửa.',
  }, [['Phòng khách', 'Tủ giày MDF phủ melamine, cao 2 m', 'm²', 2.4, 2900000]], long)
  s.at(-28, '20:20')
  await s.answerDesign(planV3, true, undefined, customer)
  await decideOrderAsCustomer(shoes, true, { note: 'Đồng ý, làm cùng màu với kệ tivi nhé.' }, customer)

  // Sơn bị trả lại một lần vì tường còn ố, lần hai mới đạt.
  await s.buyMaterial(id, 'Sơn bả tường', { from: -27, name: 'Sơn nội thất màu trắng ngà, thùng 18 lít', quantity: 3, unit: 'thùng', neededOn: -26, amount: '6450000', deliveries: [[-26, 3, 'Đủ hàng']] }, hai, long)
  s.at(-26, '08:00')
  const paint = await s.assign(id, long, { title: 'Sơn bả tường toàn căn', to: hai, due: -20 })
  s.at(-26, '09:00')
  await s.begin(paint, hai)
  s.at(-22, '16:00')
  await s.submitWork(paint, ['1508-tuong-lan-1.jpg'], hai)
  s.at(-22, '17:30')
  await s.rejectWork(paint, 'Chân tường phòng khách còn ố, chưa bả hết. Xử lý lại rồi chụp đủ sáng giúp anh.', long)
  s.at(-20, '15:30')
  await s.submitWork(paint, ['1508-tuong-lan-2.jpg'], hai)
  s.at(-20, '17:00')
  await s.approveWork(paint, [4, 4], 'Tường đã phẳng và sạch', long)

  // Nghiệm thu phần thô: khách trả lại một lần.
  s.at(-19, '09:00')
  const { rows: rough } = await roughTasks(id)
  const acceptance = await s.sendAcceptance(id, {
    title: 'Nghiệm thu phần thô: điện, trần, sơn', description: 'Kiểm tra vị trí ổ cắm, độ phẳng trần và màu sơn trước khi lát sàn.', taskIds: rough,
  }, long)
  s.at(-19, '19:30')
  await s.answerAcceptance(id, acceptance, false, 1, 'Ổ cắm đầu giường phòng con thấp hơn bản vẽ, bị giường che mất.', customer)
  s.at(-18, '16:00')
  await updateAcceptance(id, acceptance, {
    title: 'Nghiệm thu phần thô: điện, trần, sơn', description: 'Đã nâng ổ cắm phòng con lên 75 cm theo bản vẽ.', taskIds: rough,
  }, long)
  await submitAcceptance(id, acceptance, long)
  s.at(-17, '20:00')
  await s.answerAcceptance(id, acceptance, true, 2, 'Còn vết sơn bắn ở khung cửa sổ, lau giúp chị khi vệ sinh.', customer)

  // Đồ gỗ: sản xuất ở xưởng rồi chở tới lắp.
  await s.buyMaterial(id, 'Tủ bếp dưới', { from: -28, name: 'Ván MDF chống ẩm 17 mm phủ melamine trắng', specification: '1.220 × 2.440 mm', quantity: 7, unit: 'tấm', neededOn: -25, amount: '4690000', deliveries: [[-26, 4, 'Kho báo thiếu 3 tấm, giao bù sau'], [-24, 3, 'Giao bù đủ']], photo: '1508-van-go.jpg' }, binh, long)
  await s.buyMaterial(id, 'Tủ bếp trên', { from: -28, name: 'Tấm acrylic bóng gương màu trắng', specification: '1.220 × 2.440 mm', quantity: 4, unit: 'tấm', neededOn: -24, amount: '5800000', deliveries: [[-24, 4, 'Đủ hàng']] }, binh, long)
  await s.buyMaterial(id, 'Tủ áo cánh mở kịch trần', { from: -27, name: 'Ván MDF chống ẩm 17 mm phủ melamine trắng', specification: '1.220 × 2.440 mm', quantity: 11, unit: 'tấm', neededOn: -23, amount: '7370000', deliveries: [[-23, 11, 'Đủ hàng']] }, binh, long)
  await s.finishTask(id, long, { title: 'Gia công thùng tủ bếp, tủ áo tại xưởng', to: binh, priority: 'HIGH', from: -24, done: -13, due: -12, photos: ['1508-dong-thung-tu.jpg'] })
  await s.buyMaterial(id, 'Sàn gỗ', { from: -18, name: 'Sàn gỗ công nghiệp 12 mm kèm xốp lót', quantity: 55, unit: 'm²', neededOn: -15, amount: '12925000', deliveries: [[-15, 55, 'Đủ hàng, đã tính hao hụt 5%']] }, hai, long)
  await s.finishTask(id, long, { title: 'Lát sàn gỗ', to: hai, from: -15, done: -12, due: -11, photos: ['1508-san-go.jpg'] })
  await s.buyMaterial(id, 'Mặt đá', { from: -10, name: 'Mặt đá thạch anh trắng vân mây, cắt theo đo thực tế', quantity: 4.2, unit: 'md', neededOn: -2, amount: '8820000', deliveries: [[-2, 4.2, 'Đủ, không sứt cạnh']] }, hanh, long)
  await s.finishTask(id, long, { title: 'Lắp thùng tủ bếp tại công trình', description: 'Cân ni vô trước khi bắt vít. Khoan trong giờ 8h đến 11h30, 14h đến 17h theo quy định tòa nhà.', to: binh, priority: 'HIGH', from: -6, done: -3, due: -3, scores: [5, 5], comment: 'Thùng tủ thẳng, khít tường', photos: ['1508-thung-tu-bep.jpg', '1508-thung-tu-kho.jpg'] })

  // Việc đang mở cho buổi demo
  s.at(-4, '08:00')
  const closet = await s.assign(id, long, { title: 'Lắp tủ áo phòng ngủ chính', to: binh, due: 0 })
  const doors = await s.assign(id, long, { title: 'Lắp mặt đá và cánh tủ bếp', description: 'Căn khe hở cánh đều 2 mm, lắp bản lề giảm chấn.', to: binh, priority: 'HIGH', due: 1 })
  await s.assign(id, long, { title: 'Lắp kệ tivi, tủ giày', to: binh, due: 3 })
  await s.assign(id, long, { title: 'Lắp đèn, công tắc và kiểm tra điện', to: kien, department: 'TECHNICAL', due: 4 })
  await s.assign(id, long, { title: 'Lắp giường, bàn học phòng con', to: binh, due: 6 })
  await s.assign(id, long, { title: 'Vệ sinh công nghiệp, kiểm tra trước bàn giao', to: hanh, priority: 'HIGH', due: 9 })
  s.at(-3, '08:30')
  await s.begin(closet, binh)
  s.at(-1, '08:20')
  await s.begin(doors, binh)
  s.at(-1, '11:00')
  await createComment(doors, 'Chị Mai Anh dặn cánh tủ cạnh tủ lạnh mở sang trái nhé.', long)
  s.at(-1, '16:40')
  await s.submitWork(closet, ['1508-tu-ao.jpg'], binh)
  s.at(-1, '17:10')
  await s.requestMaterial(id, 'Tủ bếp dưới', { name: 'Ray ngăn kéo giảm chấn 45 cm', quantity: 3, unit: 'bộ', neededOn: 1, note: 'Cho khoang ngăn kéo cạnh bếp từ' }, binh, long)
  s.at(-1, '18:00')
  await s.shareDesign(id, 'Vị trí đèn LED tủ bếp', 'Theo ý chị Mai Anh sau khi xem thùng tủ tại nhà', '1508-den-led.png', 'Đèn âm đáy tủ trên, công tắc cạnh tủ lạnh', chau)
}

// Đầu việc thuộc phần thô đã xong, gồm điện, trần, sơn.
const roughTasks = async (projectId) => {
  const { Task } = await import('../src/models/index.js')
  const tasks = await Task.findAll({ where: { projectId, status: 'DONE' }, attributes: ['id', 'title'], order: [['id', 'ASC']] })
  return { rows: tasks.filter(({ title }) => /điện|trần|Sơn|Tháo dỡ/.test(title)).map(({ id }) => id) }
}

// Dự án đã bàn giao, đang trong thời hạn bảo hành.
const apartment0906 = async ({ long, hanh, binh, chau, hai }, { phuc }) => {
  const customer = phuc.user
  s.at(-170)
  const id = await s.openProject(long, {
    name: 'Căn hộ 0906, chung cư Mai Lâm', customerId: phuc.id, projectType: 'RESIDENTIAL',
    address: 'Căn 0906, chung cư Mai Lâm, Đông Anh, Hà Nội', description: 'Nội thất trọn gói căn hai phòng ngủ 68 m².',
    startDate: s.day(-150), endDate: s.day(-100), budget: 48000000,
  }, [[hanh, 'DEPUTY'], [chau, 'DESIGNER'], [binh, 'WORKER'], [hai, 'WORKER']])
  await updateProjectStatus(id, 'IN_PROGRESS', long)
  s.at(-165)
  const kitchen = await s.shareDesign(id, 'Mặt đứng tủ bếp', 'Tủ dài 3,6 m, ốp đá tối màu', '0906-tu-bep.png', undefined, chau)
  s.at(-164, '20:00')
  await s.answerDesign(kitchen, true, undefined, customer)
  s.at(-158)
  const contractId = await s.draftContract(id, { code: 'HĐ-0906/ML', notes: 'Bảo hành 12 tháng từ ngày bàn giao.' }, [
    ['Phần thô', 'Trần thạch cao phẳng khung xương chìm', 'm²', 30, 260000],
    ['Phần thô', 'Sơn bả tường trong nhà', 'm²', 130, 85000],
    ['Phần thô', 'Sàn gỗ công nghiệp 12 mm', 'm²', 48, 375000],
    ['Bếp', 'Tủ bếp dưới, thùng MDF chống ẩm, cánh acrylic', 'md', 3.6, 3800000],
    ['Bếp', 'Tủ bếp trên, thùng MDF chống ẩm, cánh acrylic', 'md', 3.6, 3600000],
    ['Bếp', 'Mặt đá và đá ốp bếp', 'md', 3.6, 3900000],
    ['Phòng ngủ', 'Tủ áo cánh lùa kịch trần', 'm²', 7.2, 3100000],
    ['Phòng ngủ', 'Giường 1m8', 'chiếc', 1, 12500000],
    ['Phòng khách', 'Giá sách gỗ', 'bộ', 1, 9500000],
  ], long)
  s.at(-155, '10:00')
  await s.sign(contractId, -155, long)
  await s.agreePlan(id, [
    ['Đợt 1: Tạm ứng khi ký hợp đồng', 40, -152],
    ['Đợt 2: Đồ gỗ về tới công trình', 40, -115],
    ['Đợt 3: Quyết toán khi bàn giao', 15, -98, 'SETTLEMENT'],
    ['Giữ lại bảo hành 12 tháng', 5, 265, 'WARRANTY'],
  ], '', long, customer)
  s.at(-152)
  await s.collect(id, 1, undefined, -152, 'Chuyển khoản', long)
  await s.buyMaterial(id, 'Trần thạch cao', { from: -149, name: 'Tấm thạch cao 9 mm kèm khung xương', quantity: 32, unit: 'm²', neededOn: -147, amount: '3100000', deliveries: [[-147, 32, 'Đủ hàng']] }, hai, long)
  await s.finishTask(id, long, { title: 'Đóng trần, sơn bả toàn căn', to: hai, from: -148, done: -136, due: -135, scores: [4, 4], photos: ['1508-tuong-lan-2.jpg'] })
  await s.buyMaterial(id, 'Sàn gỗ', { from: -138, name: 'Sàn gỗ công nghiệp 12 mm kèm xốp lót', quantity: 50, unit: 'm²', neededOn: -134, amount: '11750000', deliveries: [[-134, 50, 'Đủ hàng']] }, hai, long)
  await s.finishTask(id, long, { title: 'Lát sàn gỗ', to: hai, from: -134, done: -131, due: -130, photos: ['1508-san-go.jpg'] })
  await s.buyMaterial(id, 'Tủ bếp dưới', { from: -140, name: 'Ván MDF chống ẩm và cánh acrylic cho tủ bếp', quantity: 12, unit: 'tấm', neededOn: -135, amount: '10900000', deliveries: [[-135, 12, 'Đủ hàng']] }, binh, long)
  await s.buyMaterial(id, 'Tủ áo', { from: -138, name: 'Ván MDF phủ melamine và ray cánh lùa', quantity: 13, unit: 'tấm', neededOn: -132, amount: '11200000', deliveries: [[-132, 13, 'Đủ hàng']] }, binh, long)
  await s.buyMaterial(id, 'Mặt đá', { from: -126, name: 'Đá mặt bếp và đá ốp tường', quantity: 3.6, unit: 'md', neededOn: -116, amount: '9400000', deliveries: [[-116, 3.6, 'Đủ hàng']] }, hanh, long)
  s.at(-120, '10:00')
  const shelf = await s.sendChangeOrder(contractId, { title: 'Thêm kệ trang trí phòng ngủ', reason: 'Khách muốn có chỗ để loa và sách.' },
    [['Phòng ngủ', 'Kệ trang trí treo tường', 'bộ', 1, 4500000]], long)
  s.at(-120, '21:00')
  await decideOrderAsCustomer(shelf, true, {}, customer)
  s.at(-115)
  await s.collect(id, 2, undefined, -115, 'Chuyển khoản', long)
  await s.finishTask(id, long, { title: 'Lắp tủ bếp và mặt đá', to: binh, priority: 'HIGH', from: -115, done: -109, due: -109, photos: ['0906-bep.jpg'] })
  await s.finishTask(id, long, { title: 'Lắp tủ áo cánh lùa', to: binh, from: -109, done: -106, due: -107, scores: [4, 5], photos: ['0906-tu-ao.jpg'] })
  await s.finishTask(id, long, { title: 'Lắp giường, giá sách', to: binh, from: -106, done: -104, due: -103, photos: ['0906-giuong.jpg', '0906-gia-sach.jpg'] })
  await s.finishTask(id, long, { title: 'Vệ sinh, kiểm tra trước bàn giao', to: hanh, from: -103, done: -101, due: -101, photos: ['0906-phong-khach.jpg'] })
  s.at(-100, '09:00')
  const handover = await s.sendAcceptance(id, { title: 'Bàn giao căn hộ 0906', description: 'Bàn giao toàn bộ nội thất theo hợp đồng và phiếu PS-01.', isHandover: true }, long)
  s.at(-100, '10:30')
  await s.answerAcceptance(id, handover, true, 1, undefined, customer)
  await updateProjectStatus(id, 'COMPLETED', long)
  s.at(-98)
  await s.collect(id, 3, undefined, -98, 'Chuyển khoản, đã gồm PS-01', long)

  // Bảo hành: một ca đã sửa, một ca từ chối vì lỗi sử dụng. Ca thứ ba để khách gửi trực tiếp.
  s.at(-45, '19:00')
  const drawer = await createWarranty(id, { title: 'Ngăn kéo bếp bị kẹt', location: 'Bếp, ngăn kéo dưới bếp từ', description: 'Kéo ra được một nửa thì kẹt, phải đẩy mạnh mới vào.' }, s.file('0906-ngan-keo.jpg'), customer)
  s.at(-44, '08:30')
  const { taskId } = await assignRequest(id, drawer.id, { assigneeId: binh.userId, dueDate: s.day(-42) }, long)
  s.at(-43, '09:00')
  await s.begin(taskId, binh)
  s.at(-43, '10:20')
  await s.submitWork(taskId, ['0906-ngan-keo.jpg'], binh)
  s.at(-43, '11:30')
  await s.approveWork(taskId, [5, 4], 'Đã thay ray, kéo nhẹ', long)
  s.at(-20, '20:15')
  const stone = await createWarranty(id, { title: 'Sứt cạnh mặt đá', location: 'Bếp, cạnh ngoài mặt đá', description: 'Làm rơi nồi gang nên sứt một góc, nhờ công ty xem giúp.' }, s.file('0906-vo-da.jpg'), customer)
  s.at(-19, '09:00')
  await rejectRequest(id, stone.id, { note: 'Sứt do va đập khi sử dụng, không thuộc bảo hành. HouseF nhận vá đá có tính phí, anh gọi số của Trưởng dự án nếu cần.' }, long)
}

// Khách mới: thiết kế đã chốt, hợp đồng còn nháp để ký trực tiếp.
const apartment2104 = async ({ long, chau }, { lan }) => {
  s.at(-12)
  const id = await s.openProject(long, {
    name: 'Căn hộ 2104, chung cư Hồng Hà', customerId: lan.id, projectType: 'RESIDENTIAL',
    address: 'Căn 2104, chung cư Hồng Hà, Long Biên, Hà Nội', description: 'Nội thất căn một phòng ngủ 56 m². Thi công sau Tết.',
    startDate: s.day(30), endDate: s.day(70), budget: 38000000,
  }, [[chau, 'DESIGNER']])
  s.at(-8, '15:00')
  const plan = await s.shareDesign(id, 'Mặt bằng bố trí nội thất', 'Toàn bộ căn hộ', '2104-mat-bang.png', undefined, chau)
  s.at(-6, '10:30')
  await decideDesignOnBehalf(plan.versions[0].id, true, { note: 'Bà Lan xem bản in tại văn phòng và đồng ý' }, null, long)
  s.at(-3, '14:00')
  await s.draftContract(id, { code: 'HĐ-2104/HH', notes: 'Thi công sau Tết. Bảo hành 12 tháng từ ngày bàn giao.' }, [
    ['Bếp', 'Tủ bếp dưới, thùng MDF chống ẩm, cánh acrylic', 'md', 3.6, 3800000],
    ['Bếp', 'Tủ bếp trên, thùng MDF chống ẩm, cánh acrylic', 'md', 3.6, 3600000],
    ['Bếp', 'Mặt đá thạch anh bàn bếp', 'md', 3.6, 3200000],
    ['Phòng ngủ', 'Tủ áo cánh mở kịch trần', 'm²', 6, 2900000],
    ['Phòng ngủ', 'Giường 1m6 bọc đầu giường', 'chiếc', 1, 12500000],
    ['Phòng khách', 'Kệ tivi và vách ốp MDF phủ melamine vân gỗ', 'm²', 5.4, 2400000],
    ['Phần thô', 'Sàn gỗ công nghiệp 12 mm', 'm²', 38, 375000],
  ], long)
}

// Dự án do Trưởng dự án khác phụ trách: trễ việc, khách nợ tiền. Dùng cho góc nhìn giám đốc và phân quyền.
const coffeeShop = async ({ tung, chau, binh, kien, hai }, { gocPho }) => {
  s.at(-60)
  const id = await s.openProject(tung, {
    name: 'Quán cà phê Góc Phố', customerId: gocPho.id, projectType: 'COMMERCIAL', address: 'Ba Đình, Hà Nội',
    description: 'Hoàn thiện mặt bằng 120 m² thành quán cà phê.', startDate: s.day(-44), endDate: s.day(12), budget: 150000000,
  }, [[chau, 'DESIGNER'], [binh, 'WORKER'], [kien, 'WORKER'], [hai, 'WORKER']])
  await updateProjectStatus(id, 'IN_PROGRESS', tung)
  s.at(-56)
  const plan = await s.shareDesign(id, 'Mặt bằng tầng 1', 'Khu khách ngồi, quầy pha chế, kho', 'quan-mat-bang.png', undefined, chau)
  s.at(-54, '16:00')
  await decideDesignOnBehalf(plan.versions[0].id, true, { note: 'Khách ký bản in trong buổi họp' }, null, tung)
  s.at(-48)
  const contractId = await s.draftContract(id, { code: 'HĐ-GP/01', notes: 'Khai trương trước Tết.' }, [
    ['Quầy pha chế', 'Quầy pha chế khung sắt ốp gỗ', 'md', 6.2, 6500000],
    ['Quầy pha chế', 'Mặt đá thạch anh quầy', 'md', 6.2, 3200000],
    ['Khu khách ngồi', 'Ghế băng bọc nệm', 'md', 6.8, 3400000],
    ['Khu khách ngồi', 'Bàn tròn mặt gỗ', 'chiếc', 9, 1850000],
    ['Khu khách ngồi', 'Ghế gỗ', 'chiếc', 44, 950000],
    ['Khu khách ngồi', 'Vách ốp lam gỗ', 'm²', 36, 1150000],
    ['Phần thô', 'Trần và sơn tường', 'm²', 120, 345000],
    ['Phần thô', 'Sàn gỗ công nghiệp chịu nước', 'm²', 95, 420000],
    ['Phần thô', 'Hệ thống điện chiếu sáng', 'gói', 1, 38500000],
    ['Hoàn thiện', 'Biển hiệu mặt tiền', 'bộ', 1, 17090000],
  ], tung)
  s.at(-46, '10:00')
  await s.sign(contractId, -46, tung)
  await s.agreePlan(id, [
    ['Đợt 1: Tạm ứng khi ký hợp đồng', 40, -44],
    ['Đợt 2: Xong sàn, quầy về tới nơi', 40, -12],
    ['Đợt 3: Quyết toán khi bàn giao', 20, 14, 'SETTLEMENT'],
  ], '', tung)
  s.at(-44)
  await s.collect(id, 1, undefined, -44, 'Chuyển khoản', tung)
  await s.finishTask(id, tung, { title: 'Dọn mặt bằng, định vị quầy', to: hai, from: -43, done: -41, due: -41, scores: [4, 4], photos: ['quan-mat-bang-tho.jpg'] })
  await s.buyMaterial(id, 'Sàn gỗ', { from: -40, name: 'Sàn gỗ chịu nước 12 mm', quantity: 100, unit: 'm²', neededOn: -36, amount: '28500000', deliveries: [[-36, 60, 'Chuyến 1'], [-34, 40, 'Chuyến 2']] }, hai, tung)
  await s.finishTask(id, tung, { title: 'Lát sàn khu khách ngồi', to: hai, from: -34, done: -27, due: -29, scores: [4, 3], photos: ['quan-san-go.jpg'] })
  await s.buyMaterial(id, 'Quầy pha chế', { from: -30, name: 'Khung sắt hộp và ván ốp quầy', quantity: 1, unit: 'bộ', neededOn: -24, amount: '21000000', deliveries: [[-22, 1, 'Giao trễ 2 ngày']] }, binh, tung)
  await s.finishTask(id, tung, { title: 'Dựng quầy pha chế', to: binh, priority: 'HIGH', from: -22, done: -14, due: -15, scores: [4, 4], photos: ['quan-quay.jpg'] })
  s.at(-25, '10:00')
  const lamps = await s.sendChangeOrder(contractId, { title: 'Thêm 6 đèn thả trang trí', reason: 'Khu cửa sổ thiếu điểm nhấn.' },
    [['Khu khách ngồi', 'Đèn thả trang trí', 'chiếc', 6, 1450000]], tung)
  s.at(-24, '15:00')
  await rejectChangeOrder(lamps, { note: 'Chị Hương gọi điện: quán tự mua đèn, chỉ nhờ lắp' }, null, tung)
  s.at(-10)
  await s.collect(id, 2, '60000000', -10, 'Khách trả trước một phần, hẹn cuối tuần trả nốt', tung)
  s.at(-13, '08:00')
  const ceiling = await s.assign(id, tung, { title: 'Hoàn thiện trần, sơn tường', to: hai, priority: 'HIGH', due: -4 })
  await s.assign(id, tung, { title: 'Lắp hệ thống đèn', to: kien, department: 'TECHNICAL', priority: 'URGENT', due: -2 })
  await s.assign(id, tung, { title: 'Lắp ghế băng, vách lam', to: binh, due: 7 })
  s.at(-12, '08:30')
  await s.begin(ceiling, hai)
  s.at(-2, '10:00')
  await s.sendChangeOrder(contractId, { title: 'Thêm vách kính chắn gió cửa chính', reason: 'Cửa chính hướng Bắc, gió lùa thẳng vào quầy.' },
    [['Phần thô', 'Vách kính cường lực 10 mm', 'm²', 7.5, 1250000]], tung)
}

export const buildProjects = async (staff, customers) => {
  for (const [name, build] of Object.entries({ apartment1508, apartment0906, apartment2104, coffeeShop })) {
    console.log(`  dựng ${name}`)
    await build(staff, customers)
  }
}
